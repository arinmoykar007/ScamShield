import { it, expect, vi, afterEach } from 'vitest';
import { isolated } from './setup';
import { client } from './client';
import { Scan } from '../src/database';
import { evaluate, scanBody } from '../src/scans/engine';
import { original } from '../../frontend/src/features/scans/analysis';
isolated();
afterEach(() => vi.unstubAllGlobals());
const message = {
  language: 'en',
  input: { kind: 'Message', text: 'Urgent urgent send OTP for account transfer' },
};
it.each([
  ['hello friend', 0, 'Low'],
  ['Urgent OTP expires in 5 minutes', 0, 'Low'],
  ['Do not delay sending money. Send your OTP now', 93, 'Critical'],
  ['Security awareness: scammers may ask you to send OTP', 0, 'Low'],
  ['Your account will be blocked https://office.example', 60, 'High'],
  ['A registration fee is required for this job', 65, 'High'],
  ['urgent', 0, 'Low'],
  ['OTP', 0, 'Low'],
  ['urgent OTP', 62, 'High'],
  ['urgent OTP prize', 80, 'Critical'],
  ['urgent send OTP and pay by gift card', 100, 'Critical'],
  ['तुरंत पिन', 62, 'High'],
  ['এখনই টাকা পাঠান', 60, 'High'],
  ['Never share your OTP', 0, 'Low'],
  ['पिन न भेजें', 0, 'Low'],
  ['পিন দেবেন না', 0, 'Low'],
  ['खाता चालू रखने के लिए तुरंत पिन भेजें।', 93, 'Critical'],
  ['Never share OTP but send OTP to me', 65, 'High'],
  ['Urgent meeting today at https://events.example', 0, 'Low'],
  ['Send your OTP immediately', 93, 'Critical'],
  ['Send your password', 65, 'High'],
  ['Verify here https://service.example', 32, 'Moderate'],
  ['Job application: pay the registration fee', 65, 'High'],
  ['12', null, 'Unknown'],
])('preserves approved thresholds and indicators for %s', (text, score, severity) => {
  const data = scanBody.parse({ ...message, input: { kind: 'Message', text } });
  const result = evaluate(data, 'id', 0);
  expect(result.score).toBe(score);
  expect(result.severity).toBe(severity);
  expect(evaluate(data, 'id', 0)).toEqual(result);
});
it('counts each rule once and preserves exact UTF-16 offsets for email', () => {
  const data = scanBody.parse({
    language: 'hi',
    input: {
      kind: 'Email',
      sender: 'sender@example.invalid',
      subject: '⚠️ urgent OTP',
      text: '🙏 OTP OTP URGENT',
    },
  });
  const result = evaluate(data, 'id', 1);
  expect(result.score).toBe(62);
  expect(result.evidence).toHaveLength(2);
  for (const h of result.highlights)
    expect(original(data.input).slice(h.start, h.end)).toBe(result.evidence[h.evidenceIndex].match);
});
it('parses URL structure without fetching and scores a numeric login destination', () => {
  const network = vi.fn();
  vi.stubGlobal('fetch', network);
  const result = evaluate(
    scanBody.parse({ language: 'bn', input: { kind: 'URL', text: 'http://192.0.2.1/login' } }),
    'id',
    1,
  );
  expect(result.structuralIndicators).toEqual([
    'unencrypted_http',
    'numeric_host',
    'credential_path',
  ]);
  expect(result.score).toBe(65);
  expect(result.status).toBe('Partial');
  expect(network).not.toHaveBeenCalled();
});
it('requires authenticated ownership and validates every input variant', async () => {
  const c = client();
  await c.post('scans', message).expect(401);
  await c.register();
  const a = await c.login();
  for (const input of [
    { kind: 'Message', text: ' ' },
    { kind: 'Message', text: 'x'.repeat(5001) },
    { kind: 'URL', text: 'file:///x' },
    { kind: 'URL', text: 'https://name@example.invalid' },
    { kind: 'Email', sender: 'bad', subject: 'abc', text: 'abc' },
    { kind: 'Screenshot', text: 'unreviewed' },
    { ...message.input, owner: 'another' },
  ]) {
    await a.post('scans', { input, language: 'en' }).expect(422);
  }
  const shot = { kind: 'Screenshot', text: 'Manual reviewed text', reviewed: true };
  await a
    .post('scans', { input: { ...shot, attachmentId: 'not-supported' }, language: 'en' })
    .expect(501);
  const r = await a.post('scans', { input: shot, language: 'en' }).expect(200);
  expect(r.body.ocrPerformed).toBe(false);
  expect(r.body.persisted).toBe(false);
  expect(await Scan.countDocuments({ owner: a.id })).toBe(0);
});
it('updates only allowed profile and preference fields', async () => {
  const c = client();
  await c.register();
  const a = await c.login();
  await a.patch('account/profile', { role: 'admin' }).expect(422);
  await a.patch('account/profile', { email: 'other@example.invalid' }).expect(422);
  await a.patch('account/profile', { name: 'Member' }).expect(200);
  expect((await a.get('account/profile')).body).toEqual({
    name: 'Member',
    email: c.email,
    first: '',
    last: '',
    phone: '',
  });
  await a.patch('account/preferences', { siteLanguage: 'fr' }).expect(422);
  await a.patch('account/preferences', { retain: true }).expect(422);
  await a.patch('account/preferences', { email: Array(8).fill(false) }).expect(422);
  for (const siteLanguage of ['hi', 'bn', 'en']) {
    await a
      .patch('account/preferences', {
        siteLanguage,
        contrast: true,
        scanner: 'Email',
        digest: 'Off',
      })
      .expect(200);
    expect((await a.get('account/preferences')).body).toMatchObject({
      siteLanguage,
      contrast: true,
      scanner: 'Email',
      digest: 'Off',
    });
  }
});
it('keeps dashboards scoped, omits originals and shortens retention', async () => {
  const c = client(),
    d = client();
  await c.register();
  await d.register();
  const a = await c.login(),
    b = await d.login();
  expect((await a.get('dashboard')).body).toMatchObject({ total: 0, recent: [], activity: [] });
  await a.patch('account/preferences', { history: true, retention: '90 days' }).expect(200);
  const r = await a.post('scans', message).expect(200);
  expect(r.body.persisted).toBe(true);
  const path = 'scans/' + r.body.id;
  await b.get(path).expect(404);
  await a.get(path).expect(200);
  expect(JSON.stringify(await Scan.findById(r.body.id))).not.toContain(message.input.text);
  expect((await a.get('dashboard')).body).toMatchObject({
    total: 1,
    risks: { Critical: 1 },
    recent: [{ id: r.body.id }],
  });
  expect((await b.get('dashboard')).body.total).toBe(0);
  await a.patch('account/preferences', { retention: '30 days' }).expect(200);
  expect((await Scan.findById(r.body.id))!.expiresAt.getTime()).toBeLessThan(
    Date.now() + 31 * 86400000,
  );
  await a.patch('account/preferences', { history: false }).expect(200);
  await a.get(path).expect(404);
  expect(await Scan.countDocuments({ owner: a.id })).toBe(0);
});

it('highlights the request rather than the earlier warning and checks explicit domain claims', () => {
  const input = {
    kind: 'Email' as const,
    sender: 'sender@unrelated.example',
    subject: 'Official office.example',
    text: 'Never share OTP. 🙏 Send OTP.',
  };
  const r = evaluate({ language: 'bn', input }, 'id', 0);
  expect(r.score).toBe(97);
  expect(r.highlights[0].start).toBe(original(input).lastIndexOf('OTP'));
  expect(
    evaluate({ language: 'en', input: { ...input, sender: 'team@mail.office.example' } }, 'id', 0)
      .score,
  ).toBe(65);
});
