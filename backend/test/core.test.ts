import { startupDiagnostic } from '../src/startup';
import mongoose from 'mongoose';
import { expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { configuration } from '../src/config';
import { Audit, RuleSet, Scan, Session, Token, User } from '../src/database';
import { cookie, limit, finish } from '../src/core';
import express from 'express';
import { isolated, origin, config } from './setup';
isolated();
const app = createApp(config);
it('rejects unsafe startup settings and omits private details', () => {
  expect(() => configuration({})).toThrow('Invalid backend configuration');
  expect(() =>
    configuration({
      NODE_ENV: 'production',
      ORIGINS: origin,
      MONGODB_URI: 'mongodb://localhost/scamshield',
      SECURITY_KEY: config.key,
    }),
  ).toThrow();
  const env = { NODE_ENV: 'development', ORIGINS: origin, SECURITY_KEY: config.key };
  for (const uri of [
    'mongodb+srv://db.example.invalid/',
    'mongodb+srv://<db_username>@db.example.invalid/scamshield',
    'mongodb+srv://db.example.invalid/scamshield?tls=false',
  ]) {
    expect(() => configuration({ ...env, MONGODB_URI: uri })).toThrow(
      'Invalid backend configuration',
    );
  }
  expect(configuration({ ...env, MONGODB_URI: 'mongodb://localhost/scamshield' }).production).toBe(
    false,
  );
  expect(cookie({ ...config, production: true }, 'sample', 30)).toMatch(
    /__Host-ss=.*HttpOnly; Secure; SameSite=Strict/,
  );
});
it('checks liveness, readiness, request IDs, security headers and generated API', async () => {
  const res = await request(app).get('/api/v1/health').expect(200);
  expect(res.headers['x-request-id']).toBeTruthy();
  expect(res.headers['x-content-type-options']).toBe('nosniff');
  await request(app).get('/api/v1/ready').expect(200, { ready: true });
  expect((await request(app).get('/api/v1/openapi.json')).body.paths['/ready']).toBeTruthy();
});
it('keeps liveness independent of failed database readiness', async () => {
  const ping = vi
    .spyOn(mongoose.connection.db!, 'command')
    .mockRejectedValueOnce(Error('private database error'));
  try {
    const response = await request(app).get('/api/v1/ready').expect(503);
    expect(response.body).toEqual({ ready: false });
    await request(app).get('/api/v1/health').expect(200);
  } finally {
    ping.mockRestore();
  }
});
it('denies foreign origins and unsupported requests', async () => {
  await request(app).get('/api/v1/health').set('Origin', 'https://other.invalid').expect(403);
  await request(app).post('/api/v1/nope').expect(403);
  await request(app).get('/api/v1/nope').expect(404);
});
it('rejects oversized and malformed bodies without echoing content', async () => {
  await request(app)
    .post('/api/v1/test')
    .send({ data: 'a'.repeat(34000) })
    .expect(413);
  const res = await request(app).post('/api/v1/test').type('json').send('{"private":').expect(400);
  expect(res.text).not.toContain('private');
});
it('enforces actual TTL, unique and ownership indexes', async () => {
  for (const m of [Audit, Session, Scan, Token])
    expect(await m.collection.indexes()).toContainEqual(
      expect.objectContaining({ expireAfterSeconds: 0 }),
    );
  for (const m of [Session, Scan, Token])
    expect((await m.collection.indexes()).some((i) => i.key.owner === 1)).toBe(true);
  for (const m of [User, RuleSet, Token, Session])
    expect((await m.collection.indexes()).some((i) => i.unique)).toBe(true);
});
it('enforces uniqueness and model constraints', async () => {
  const fixture = { email: 'test@example.invalid', name: 'Test', passwordHash: 'fixture' };
  await User.create(fixture);
  await expect(User.create(fixture)).rejects.toMatchObject({ code: 11000 });
  await expect(new Scan({ score: 101 }).validate()).rejects.toThrow();
  expect(() => new User({ ...fixture, extra: true })).toThrow();
});
it('limits repeated requests', async () => {
  const a = express();
  a.use(limit(1));
  a.use((_req, res) => res.end());
  finish(a);
  await request(a).get('/').expect(200);
  await request(a).get('/').expect(429);
});

it('reports only allowlisted startup causes through MongoDB selection errors', () => {
  const cause = { code: 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR', message: 'private' };
  const error = { reason: { servers: new Map([['private', { error: { cause } }]]) } };
  expect(startupDiagnostic(error)).toContain('ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR');
  expect(startupDiagnostic(error)).not.toContain('private');
  expect(startupDiagnostic({ code: 'private', message: 'private' })).toBe('unknown');
  expect(startupDiagnostic({ code: 18 })).toContain('authentication');
  expect(startupDiagnostic({ code: 13 })).toContain('authorization');
  expect(startupDiagnostic({ code: 85 })).toContain('Index');
  expect(startupDiagnostic({ code: 'EADDRINUSE' })).toContain('Port');
});
