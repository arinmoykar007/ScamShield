import { questions, scenarios } from '../../frontend/src/pages/learning/content';
import { it, expect, vi, beforeAll } from 'vitest';
import { isolated } from './setup';
import { client } from './client';
import { csv } from '../src/scans/history';
import { mailer } from '../src/auth/security';
import { notify } from '../src/member/inbox';
import { User } from '../src/database';
import { seedLessons, Lesson } from '../src/member/learning';
isolated();
const c = client(),
  d = client();
let a: Awaited<ReturnType<typeof c.login>>, b: typeof a;
const scan = {
  language: 'en',
  input: { kind: 'Message', text: 'urgent send OTP for account access PRIVATE' },
};
const report = {
  title: 'Private name',
  description: 'Personal contact private@example.invalid',
  category: 'Email / phishing',
  platform: 'Email',
  publish: true,
  processingConsent: true,
};
beforeAll(async () => {
  await c.register();
  await d.register();
  a = await c.login();
  b = await d.login();
});
it('paginates own history, compares, exports and rolls back mixed-owner actions', async () => {
  for (const s of [a, b])
    await s.patch('account/preferences', { history: true, retention: '30 days' }).expect(200);
  const x = (await a.post('scans', scan).expect(200)).body.id;
  const y = (await a.post('scans', scan).expect(200)).body.id;
  const z = (await b.post('scans', scan).expect(200)).body.id;
  await a.post('history/bookmark', { ids: [x], bookmarked: true }).expect(204);
  const list = await a
    .get('history?query=Urgent&stars=true&type=Message&risk=Critical&pageSize=1&sort=Oldest')
    .expect(200);
  expect(list.body).toMatchObject({ total: 1, items: [{ id: x, bookmarked: true }] });
  expect((await a.post('history/compare', { ids: [y, x] })).body[0].id).toBe(y);
  await a.post('history/compare', { ids: [x, z] }).expect(404);
  await b.post('scans/' + x + '/feedback', { choice: 'helpful' }).expect(404);
  await a.post('scans/' + x + '/feedback', { choice: 'helpful' }).expect(204);
  const out = { ids: [x, y], format: 'csv', details: true, includeOriginal: false };
  await a.post('history/export', { ...out, includeOriginal: true }).expect(422);
  await a.post('history/export', { ...out, ids: [x, z] }).expect(404);
  const file = await a.post('history/export', out).expect(200);
  expect(file.text).toContain('Critical');
  expect(file.text).not.toContain('PRIVATE');
  expect((await a.post('history/export', { ...out, format: 'json' })).body).toHaveLength(2);
  await a.post('history/delete', { ids: [x, z] }).expect(404);
  await a.get('scans/' + x).expect(200);
  await a.post('history/delete', { ids: [x, y] }).expect(204);
  await a.get('scans/' + x).expect(404);
});
it('quotes spreadsheet cells defensively', () => {
  for (const value of ['=3', '  +4', '\t@abc', '-1'])
    expect(csv(value).startsWith('"\'')).toBe(true);
  expect(csv('a"b')).toBe('"a""b"');
});
it('requires consent and private evidence ownership, deduplicates and withholds publication', async () => {
  await a.post('reports', { ...report, processingConsent: false }).expect(422);
  const foreign = (await b.post('scans', scan)).body.id;
  await a.post('reports', { ...report, evidenceId: foreign }).expect(404);
  const r = await a.post('reports', report).expect(201);
  await a.post('reports', report).expect(409);
  await b.get('reports/' + r.body.id).expect(404);
  expect((await a.get('reports/' + r.body.id)).body.status).toBe('pending');
  expect((await b.get('community')).body.total).toBe(0);
  expect((await b.get('community/insights')).body.categories).toEqual({});
});
it('uses approved content, idempotent progress, and separate bookmarks', async () => {
  await seedLessons();
  await seedLessons();
  expect(await Lesson.countDocuments()).toBeGreaterThan(1);
  const lesson = (await a.get('learning/modules')).body[0].lessons[0];
  await a.post('learning/bookmarks', { id: lesson.id, saved: true }).expect(204);
  expect((await a.get('learning/bookmarks')).body).toEqual([lesson.id]);
  await a.post('learning/lessons/' + lesson.id + '/complete').expect(200);
  await a.post('learning/lessons/' + lesson.id + '/complete').expect(200);
  const progress = (await a.get('learning/progress')).body;
  expect(progress.activity).toHaveLength(1);
  expect(progress.achievements['First lesson']).toBe(true);
  expect((await b.get('learning/progress')).body.activity).toHaveLength(0);
});
it('withholds keys and grades complete quizzes and simulations on the server', async () => {
  const q = (await a.get('learning/quiz/0')).body;
  expect(q[0]).not.toHaveProperty('correct');
  expect(q[0]).not.toHaveProperty('explanation');
  const answers = q.map(({ id }: { id: string }) => ({ id, choice: 0 }));
  await a.post('learning/quiz', { answers, moduleId: '0', score: 100 }).expect(422);
  await a.post('learning/quiz', { answers: [], moduleId: '0' }).expect(422);
  const result = await a.post('learning/quiz', { answers, moduleId: '0' }).expect(200);
  expect(result.body.score).toBeLessThan(100);
  const cases = (await a.get('learning/simulation')).body;
  expect(cases[0]).not.toHaveProperty('hits');
  await a
    .post('learning/simulation', {
      decisions: cases.map(({ id }: { id: string }) => ({ id, choice: 0, indicators: [] })),
    })
    .expect(200);
});
it('grades decisions separately from warning signs and preserves the best attempt', async () => {
  for (const percent of [0, 40, 100, 0]) {
    const answers = questions.map(([, choices, key], i) => ({
      id: String(i),
      choice:
        i < (questions.length * percent) / 100
          ? Number(key)
          : (Number(key) + 1) % choices.split('|').length,
    }));
    const quiz = await b.post('learning/quiz', { moduleId: '0', answers }).expect(200);
    expect(quiz.body.score).toBe(percent);
    const decisions = scenarios.map((row, i) => {
      const key = ['Likely genuine', 'Suspicious', 'Not sure'].indexOf(row[3]);
      return {
        id: String(i),
        choice: i < (scenarios.length * percent) / 100 ? key : (key + 1) % 3,
        indicators: percent === 0 ? [] : percent === 40 ? [0] : row[5],
      };
    });
    if (percent === 40)
      await b
        .post('learning/simulation', {
          decisions: decisions.map((d, i) => (i ? d : { ...d, indicators: [0, 0] })),
        })
        .expect(422);
    const sim = await b.post('learning/simulation', { decisions }).expect(200);
    expect(sim.body.score).toBe(percent);
    expect(sim.body.feedback.map((f: { identified: number }) => f.identified)).toEqual(
      scenarios.map((row) =>
        percent === 0
          ? 0
          : percent === 40
            ? Number(row[5].some((n) => Number(n) === 0))
            : row[5].length,
      ),
    );
  }
  const { activity } = (await b.get('learning/progress').expect(200)).body;
  for (const id of ['q0', 'sim'])
    expect(activity).toContainEqual(expect.objectContaining({ id, score: 100 }));
});
it('enforces conversation ownership and notification controls', async () => {
  const ticket = await a
    .post('support', { category: 'Account', subject: 'Question', description: 'Help' })
    .expect(201);
  const path = 'support/' + ticket.body.id;
  await b.get(path).expect(404);
  await b.post(path + '/reply', { text: 'No' }).expect(404);
  await a.post(path + '/reply', { text: 'more', staff: true }).expect(422);
  await a.post(path + '/reply', { text: 'more' }).expect(204);
  expect((await a.get(path)).body.messages).toHaveLength(2);
  const notices = (await a.get('notifications?unread=true&kind=risk')).body;
  expect(notices.total).toBeGreaterThan(0);
  await b.patch('notifications', { ids: [notices.items[0].id], unread: false }).expect(204);
  expect((await a.get('notifications?unread=true')).body.total).toBe(notices.total);
  await a.patch('notifications', { ids: 'all', unread: false }).expect(204);
  expect((await a.get('notifications?unread=true')).body.total).toBe(0);
});
it('sends support email only with double opt-in and never includes support content', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
  try {
    const transport = mailer(true, { apiKey: 'fixture', from: 'sender@example.invalid' });
    const user = await User.findById(a.id);
    await notify(user!, 'support', transport, true);
    expect(send).not.toHaveBeenCalled();
    await a.patch('account/preferences', { supportEmail: true }).expect(200);
    const opted = await User.findById(a.id);
    await notify(opted!, 'support', transport, false);
    expect(send).not.toHaveBeenCalled();
    await notify(opted!, 'support', transport, true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toBe('https://api.resend.com/emails');
    expect(send.mock.calls[0][1]?.body).not.toContain('Question');
  } finally {
    send.mockRestore();
  }
});
