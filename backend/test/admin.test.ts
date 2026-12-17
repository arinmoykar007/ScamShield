import { expect, it, beforeAll } from 'vitest';
import { client, password } from './client';
import { isolated, config } from './setup';
import { authenticator, newSecret, seal } from '../src/auth/security';
import { provision } from '../src/auth/admin';
import { Audit, User, RuleSet } from '../src/database';
import { Post } from '../src/member/records';
isolated();
async function administrator() {
  const c = client();
  await c.register();
  const user = await User.findOne({ email: c.email });
  const secret = newSecret();
  await User.updateOne({ _id: user!._id }, { totp: seal(secret, config.key, user!.id) });
  await provision(user!.id);
  const pending = await c.login();
  const totp = authenticator(secret, c.email);
  const signed = c.session(
    await pending.post('auth/challenge', { code: totp.generate() }).expect(200),
  );
  return {
    ...signed,
    async change(path: string, change: object, status = 204) {
      // Simulate independent time steps only in this disposable database.
      await User.updateOne({ _id: signed.id }, { lastStep: -1 });
      return signed
        .post('admin/' + path, { password, code: totp.generate(), reason: 'review', change })
        .expect(status);
    },
  };
}
type Admin = Awaited<ReturnType<typeof administrator>>;
let a: Admin, b: Admin, m: Awaited<ReturnType<ReturnType<typeof client>['login']>>;
beforeAll(async () => {
  a = await administrator();
  b = await administrator();
  const c = client();
  await c.register();
  m = await c.login();
});
const report = {
  title: 'Sensitive name',
  description: 'Secret user details private@example.invalid',
  category: 'Phone call',
  platform: 'Phone',
  processingConsent: true,
};
const data = { language: 'en', input: { kind: 'Message', text: 'Urgent account call now' } };
it('restricts privileged services and projects limited user details', async () => {
  for (const path of [
    'users',
    'support',
    'lessons',
    'reports',
    'rules',
    'audit',
    'overview',
    'analytics',
    'health',
    'settings',
    'feedback',
  ]) {
    await m.get('admin/' + path).expect(403);
    await a.get('admin/' + path).expect(200);
  }
  await m.post('admin/rules', {}).expect(403);
  const row = await a.get('admin/users/' + b.id).expect(200);
  expect(Object.keys(row.body).sort()).toEqual(
    ['id', 'name', 'role', 'email', 'verified', 'suspended', 'createdAt'].sort(),
  );
  await a.post('admin/settings', { change: { reportsEnabled: false } }).expect(422);
  await a.change('settings', { aiEnabled: true, reportsEnabled: true, role: 'admin' }, 422);
});
it('filters and pages the authorized user directory without expanding email visibility', async () => {
  const filter = 'admin/users?status=active&role=user&order=oldest&pageSize=1';
  const response = await a.get(filter + '&query=' + m.id).expect(200);
  expect(response.body.total).toBe(1);
  expect(response.body.counts).toEqual({ active: 3, suspended: 0, unverified: 0 });
  expect(response.body.items[0].id).toBe(m.id);
  expect(response.body.items[0]).not.toHaveProperty('email');
  expect((await a.get(filter + '&query=test').expect(200)).body.total).toBeGreaterThan(0);
  expect((await a.get(filter + '&query=.*').expect(200)).body.total).toBe(0);
  expect((await a.get(filter + '&page=2').expect(200)).body.items).toHaveLength(0);
  await a.get('admin/users?status=unknown').expect(422);
  await m.get(filter).expect(403);
});
it('publishes only reviewed enum projections, protects private reports and supports removal', async () => {
  const r = (await m.post('reports', { ...report, publish: true }).expect(201)).body;
  const path = 'reports/' + r.id;
  await a.change(path, { action: 'publish' }, 422);
  await a.change(path, { action: 'publish', redactionReviewed: true }, 200);
  const feed = await m.get('community?platform=Phone').expect(200);
  expect(feed.body.total).toBe(1);
  for (const s of [m.id, r.id, report.title, 'private@example.invalid'])
    expect(feed.text).not.toContain(s);
  expect((await m.get('community/insights')).body.categories['Phone call']).toBe(1);
  expect((await m.get('notifications?kind=report')).body.total).toBe(1);
  await a.change(path, { action: 'remove' }, 200);
  expect(await Post.countDocuments()).toBe(0);
  const p = (
    await m.post('reports', { ...report, description: 'Private report example', publish: false })
  ).body;
  await a.change('reports/' + p.id, { action: 'publish', redactionReviewed: true }, 409);
  await a.change('reports/' + p.id, { action: 'reject' }, 200);
  expect((await m.get('reports/' + p.id)).body.status).toBe('rejected');
});
it('authorizes conversation and catalog updates and records privileged actions', async () => {
  const id = (
    await m.post('support', { category: 'General', subject: 'Question', description: 'Help' })
  ).body.id;
  const path = 'support/' + id;
  await a.change(path, { action: 'reply', text: 'Please review your inbox' });
  expect((await m.get(path)).body.messages[1].staff).toBe(true);
  await b.change(path, { action: 'resolve' });
  await m.post(path + '/reply', { text: 'Again' }).expect(404);
  await b.change(path, { action: 'reopen' });
  const edit = {
    id: '0-0',
    title: 'Private practice',
    reading: 'Updated explanation',
    published: false,
  };
  await b.change('lessons', edit);
  await m.get('learning/lessons/0-0').expect(404);
  await b.change('lessons', { ...edit, published: true });
  expect((await m.get('learning/lessons/0-0')).body.name).toBe(edit.title);
  expect(
    await Audit.exists({ actor: a.id, target: id, action: 'ticket.update.reply.review' }),
  ).toBeTruthy();
});
it('separates drafting and approval, bounds literals and preserves score and version history', async () => {
  const record = async () => (await m.post('scans', data).expect(200)).body;
  await m.patch('account/preferences', { history: true, retention: '30 days' }).expect(200);
  const first = await record();
  const indicator = { label: 'pressure', pattern: 'call now' };
  await b.change('rules', { indicators: [{ ...indicator, pattern: '(a+)+$' }] }, 422);
  await b.change('rules', { indicators: [{ ...indicator, points: 80 }] }, 422);
  const draft = (await a.change('rules', { indicators: [indicator] }, 200)).body;
  const path = 'rules/' + draft.id;
  await a.change(path, { action: 'approve' }, 403);
  await b.change(path, { action: 'activate' }, 409);
  await b.change(path, { action: 'approve' }, 200);
  expect((await record()).ruleVersion).toBe(first.ruleVersion);
  await b.change(path, { action: 'publish' }, 200);
  await b.change(path, { action: 'activate' }, 200);
  const active = await record();
  expect(active.score).toBe(first.score);
  expect(active.supplemental.hits).toEqual([{ label: 'pressure', start: 15, end: 23, points: 0 }]);
  expect(active.ruleVersion).toContain(draft.release);
  await b.change(path, { action: 'deactivate' }, 200);
  expect((await record()).ruleVersion).toBe(first.ruleVersion);
  expect((await m.get('scans/' + active.id)).body.ruleVersion).toBe(active.ruleVersion);
  expect((await RuleSet.findById(draft.id))!.phase).toBe('published');
  await m.post('scans/' + first.id + '/feedback', { choice: 'inaccurate' }).expect(204);
  await a.change('feedback/' + first.id, { reviewed: true });
  expect((await a.get('admin/feedback')).body.total).toBe(0);
});
it('keeps rejected releases inactive and excludes secrets from audit and settings', async () => {
  const third = await administrator();
  const draft = (
    await third.change('rules', { indicators: [{ label: 'offer', pattern: 'claim bonus' }] }, 200)
  ).body;
  const reviewer = await administrator();
  await reviewer.change('rules/' + draft.id, { action: 'reject' }, 200);
  await reviewer.change('rules/' + draft.id, { action: 'publish' }, 409);
  expect((await RuleSet.findById(draft.id))!.phase).toBe('rejected');
  const audit = await third.get('admin/audit');
  expect(audit.text).not.toContain(password);
  expect(audit.text).not.toContain('claim bonus');
});
it('reports only aggregate counts and enforces operational settings', async () => {
  const analytics = await a.get('admin/analytics?rangeDays=7').expect(200);
  expect(analytics.body.activity.activeUsers).toBeGreaterThanOrEqual(3);
  expect(analytics.text).not.toContain(m.id);
  expect(analytics.text).not.toContain(report.description);
  const health = (await a.get('admin/health')).body;
  expect(health.database).toBe(true);
  expect(health.ai).toBe('unconfigured');
  await a.change('settings', { aiEnabled: false, reportsEnabled: false });
  await m.post('reports', { ...report, publish: true }).expect(503);
  expect((await a.get('admin/settings')).body.reportsEnabled).toBe(false);
});
