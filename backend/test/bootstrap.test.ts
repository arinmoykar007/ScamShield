import { expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { bootstrapCheck, bootstrapFirst } from '../src/auth/bootstrap';
import { authenticator, hash } from '../src/auth/security';
import { random } from '../src/core';
import { AdminBootstrap, Audit, User, Session } from '../src/database';
import { config, isolated } from './setup';

isolated('scamshield_production');
const origin = 'https://site.example.invalid';
const c = { ...config, origins: [origin], production: true, originSecret: random() };
const app = createApp(c);
const headers = {
  'X-Origin-Secret': c.originSecret,
  'X-Forwarded-For': '192.0.2.72',
  Origin: origin,
};
const post = (path: string, body: object, auth: Record<string, string> = {}) =>
  request(app)
    .post('/api/v1/auth/' + path)
    .set(headers)
    .set(auth)
    .send(body);
const health = (auth: Record<string, string>) =>
  request(app).get('/api/v1/admin/health').set(headers).set(auth);
const session = (response: request.Response) => ({
  Cookie: response.headers['set-cookie'][0].split(';')[0],
  'X-CSRF-Token': response.body.csrfToken,
});
const password = random();
const member = {
  name: 'Member',
  email: 'member@example.invalid',
  password,
  confirmPassword: password,
  acceptedTerms: true,
};
function operator(
  address: string,
  options: { db?: string; wrongCode?: boolean; decline?: boolean } = {},
) {
  let secret = '';
  let codes: string[] = [];
  let enrollment = '';
  const answers = ['scamshield_production', address, address, password, password];
  answers[0] = options.db ?? answers[0];
  const io = {
    async ask(label: string) {
      if (answers.length) return answers.shift()!;
      if (label.includes('six-digit')) {
        const otp = authenticator(secret, address);
        enrollment = otp.generate();
        if (options.wrongCode) {
          let bad = '000000';
          while (otp.validate({ token: bad, window: 1 }) !== null)
            bad = String(Number(bad) + 1).padStart(6, '0');
          return bad;
        }
        return enrollment;
      }
      return options.decline ? 'cancel' : 'CREATE ADMIN';
    },
    display(text: string) {
      const lines = text.split('\n').slice(1);
      if (lines.length === 1) secret = lines[0];
      if (lines.length === 8) codes = lines;
    },
  };
  return {
    address,
    io,
    get codes() {
      return codes;
    },
    get enrollment() {
      return enrollment;
    },
    fresh() {
      return authenticator(secret, address).generate({ timestamp: Date.now() + 30000 });
    },
  };
}

it('checks prerequisites with one database confirmation and no enrollment or writes', async () => {
  const prompts: string[] = [];
  await bootstrapCheck(c, {
    async ask(label) {
      prompts.push(label);
      return 'scamshield_production';
    },
    display() {
      throw Error('Unexpected enrollment');
    },
  });
  expect(prompts).toEqual(['Type the production database name to confirm']);
  expect(
    await Promise.all([
      User.countDocuments(),
      AdminBootstrap.countDocuments(),
      Audit.countDocuments(),
    ]),
  ).toEqual([0, 0, 0]);
});

it('rejects forged identity, wrong environment, wrong confirmation, bad MFA and cancellation without writes', async () => {
  await post('register', { ...member, operatorEstablished: true }).expect(422);
  await post('bootstrap', {}).expect(404);
  const email = 'test@example.invalid';
  await expect(bootstrapFirst(config, operator(email).io)).rejects.toThrow('wrong_database');
  await expect(bootstrapFirst(c, operator(email, { db: 'scamshield' }).io)).rejects.toThrow(
    'not_confirmed',
  );
  await expect(bootstrapFirst(c, operator(email, { wrongCode: true }).io)).rejects.toThrow(
    'invalid_proof',
  );
  await expect(bootstrapFirst(c, operator(email, { decline: true }).io)).rejects.toThrow(
    'not_confirmed',
  );
  expect(await User.countDocuments()).toBe(0);
  expect(await AdminBootstrap.countDocuments()).toBe(0);
  expect(await Audit.countDocuments({ action: 'admin.bootstrap.cli' })).toBe(0);
});

it('blocks an existing administrator even when no marker exists', async () => {
  const existing = await User.create({
    email: 'existing@example.invalid',
    name: 'Existing',
    passwordHash: await hash(password),
    role: 'admin',
    suspended: true,
  });
  try {
    await expect(bootstrapFirst(c, operator('other@example.invalid').io)).rejects.toThrow(
      'already_initialized',
    );
  } finally {
    await User.deleteOne({ _id: existing._id });
  }
});

it('atomically creates one dedicated account, requires MFA and revokes sessions', async () => {
  const normal = session(await post('register', member).expect(200));
  await health(normal).expect(403);
  await expect(bootstrapFirst(c, operator(member.email).io)).rejects.toThrow('existing_account');
  const attempts = [operator('first@example.invalid'), operator('second@example.invalid')];
  const results = await Promise.allSettled(attempts.map((op) => bootstrapFirst(c, op.io)));
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  const op = attempts[results.findIndex((r) => r.status === 'fulfilled')];
  expect(await User.countDocuments()).toBe(2);
  expect(await AdminBootstrap.countDocuments()).toBe(1);
  const admin = await User.findOne({ role: 'admin' }).orFail();
  expect(admin.email).toBe(op.address);
  expect(admin.verified).toBe(false);
  expect(admin.operatorEstablished).toBe(true);
  expect(admin.epoch).toBe(1);
  expect(admin.recovery).toHaveLength(8);
  expect(admin.recovery.some((d) => op.codes.includes(d))).toBe(false);
  expect(await Audit.countDocuments({ action: 'admin.bootstrap.cli', target: admin._id })).toBe(1);
  expect(await Audit.countDocuments({ action: 'totp.enabled' })).toBe(1);
  expect(await Audit.countDocuments({ action: 'email.verified' })).toBe(0);
  expect(await Session.countDocuments({ owner: admin._id })).toBe(0);
  await expect(bootstrapFirst(c, operator('third@example.invalid').io)).rejects.toThrow(
    'already_initialized',
  );
  await health(normal).expect(403);
  const credentials = { email: op.address, password };
  await post('login', { ...credentials, password: random() }).expect(401);
  const challenge = await post('login', credentials).expect(200);
  expect(challenge.body.stage).toBe('challenge');
  const pending = session(challenge);
  await health(pending).expect(401);
  await post('challenge', { code: op.enrollment }, pending).expect(401);
  const active = await post('challenge', { code: op.fresh() }, pending).expect(200);
  expect(active.body).toMatchObject({
    role: 'admin',
    stage: 'active',
    verified: false,
    twoFactorEnabled: true,
  });
  const signed = session(active);
  await health(pending).expect(401);
  await health(signed).expect(200);
  await post('totp/disable', { password, code: '000000' }, signed).expect(403);
  const again = session(await post('login', credentials).expect(200));
  const backup = session(await post('challenge', { code: op.codes[0] }, again).expect(200));
  const retry = session(await post('login', credentials).expect(200));
  await post('challenge', { code: op.codes[0] }, retry).expect(401);
  await post(
    'password',
    { currentPassword: password, newPassword: random(), code: op.codes[1] },
    backup,
  ).expect(204);
  await health(backup).expect(401);
  await health(signed).expect(401);
  await health(normal).expect(403);
  expect(await Session.countDocuments({ owner: admin._id })).toBe(0);
  // Even removal in this disposable replica must not reopen the first-admin path.
  await User.deleteOne({ _id: admin._id });
  await expect(bootstrapFirst(c, operator('third@example.invalid').io)).rejects.toThrow(
    'already_initialized',
  );
}, 30000);
