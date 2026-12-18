import { test, expect } from 'vitest';
import request from 'supertest';
import { client, password } from './client';
import { isolated, origin } from './setup';
import { User, Scan, Session } from '../src/database';
import { Ticket, Notice, Post, Report } from '../src/member/records';
import { Progress } from '../src/member/learning';
import { random } from '../src/core';
isolated();
test('account export and erasure require CSRF and proof, exclude secrets and isolate owners', async () => {
  const a = client(),
    b = client();
  await a.register();
  await b.register();
  const s = await a.login(),
    other = await b.login();
  const owner = s.id;
  const remove = (body: object, csrf = s.csrf) =>
    request(a.app)
      .delete('/api/v1/account')
      .set('Origin', origin)
      .set('Cookie', s.cookie)
      .set('X-CSRF-Token', csrf)
      .send(body);
  await a.post('account/export', { password }).expect(401);
  await s.post('account/export', { password, owner: other.id }).expect(422);
  await s.post('account/export', { password: random() }).expect(401);
  await s.patch('account/preferences', { history: true, retention: '30 days' }).expect(200);
  const text = 'Urgent payment ' + random();
  await s.post('scans', { input: { kind: 'Message', text }, language: 'en' }).expect(200);
  await s
    .post('support', { subject: 'synthetic', description: 'private', category: 'Other' })
    .expect(201);
  await s.post('learning/lessons/0-0/complete').expect(200);
  const report = await s
    .post('reports', {
      title: 'Synthetic test',
      description: 'Synthetic concern',
      category: 'Shopping',
      platform: 'SMS',
      processingConsent: true,
      publish: true,
    })
    .expect(201);
  await Post.create({ source: report.body.id, category: 'Shopping', platform: 'SMS' });
  const data = await s.post('account/export', { password }).expect(200);
  expect(data.body.profile.email === a.email).toBe(true);
  expect(data.body.scans).toHaveLength(1);
  expect(data.body.learning).toHaveLength(1);
  expect(data.body.support).toHaveLength(1);
  expect(
    [password, text, 'passwordHash', 'csrfToken', 'recovery', b.email].some((v) =>
      data.text.includes(v),
    ),
  ).toBe(false);
  const body = { password, confirm: 'DELETE' };
  await remove(body, '').expect(403);
  await remove({ ...body, owner: other.id }).expect(422);
  await remove({ ...body, password: random() }).expect(401);
  await remove(body).expect(204);
  await s.get('account/profile').expect(401);
  await other.get('account/profile').expect(200);
  expect(await User.exists({ _id: owner })).toBeNull();
  expect(await Scan.countDocuments({ owner })).toBe(0);
  expect(await Session.countDocuments({ owner })).toBe(0);
  expect(await Notice.countDocuments({ owner })).toBe(0);
  expect(await Progress.countDocuments({ owner })).toBe(0);
  expect(await Report.countDocuments({ owner })).toBe(0);
  expect(await Ticket.countDocuments({ owner })).toBe(0);
  expect(await Post.exists({ source: report.body.id })).toBeNull();
});
test('rejects object operators, keeps failure bodies private and advertises configured test delivery', async () => {
  const c = client();
  expect((await c.get('auth/delivery').expect(200)).body.mode).toBe('configured');
  const marker = random();
  const res = await c.post('auth/login', { email: { $ne: marker }, password }).expect(422);
  expect(res.text.includes(marker) || res.text.includes(password)).toBe(false);
  await c.register();
  const s = await c.login();
  await s.get('history?query%5B%24ne%5D=synthetic').expect(422);
  await s.get('admin/overview').expect(403);
});
