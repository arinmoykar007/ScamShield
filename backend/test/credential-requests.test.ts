import { expect, it } from 'vitest';
import { evaluate, scanBody } from '../src/scans/engine';
import { analyzeScan } from '../src/scans/assist';
import { original } from '../../frontend/src/features/scans/analysis';

const alert = `URGENT BANK ALERT

Your bank account will be blocked within 30 minutes.

Reply with your banking password, ATM PIN and OTP immediately to avoid permanent account suspension.`;

it.each(['Message', 'Email', 'Screenshot'])(
  'retains both bank threat and credential evidence for %s without a provider',
  async (kind) => {
    const data = scanBody.parse({
      language: 'en',
      input: {
        kind,
        text: alert,
        ...(kind === 'Screenshot'
          ? { reviewed: true }
          : kind === 'Email'
            ? { sender: 'alert@example.org', subject: 'Notice' }
            : {}),
      },
    });
    const base = evaluate(data, 'id', 0);
    const result = await analyzeScan(base, data, new AbortController().signal);
    expect(result).toMatchObject({
      score: 100,
      severity: 'Critical',
      method: 'rules',
      ai: { status: 'not_requested' },
    });
    expect(result.evidence.map((e) => [e.label, e.match, e.points])).toEqual([
      ['Urgent language', 'blocked', 28],
      ['Sensitive information', 'password', 72],
    ]);
    for (const h of base.highlights)
      expect(original(data.input).slice(h.start, h.end)).toBe(base.evidence[h.evidenceIndex].match);
  },
);

it.each([
  ['To avoid temporary card suspension, send your ATM PIN.', 93],
  ['Please respond to us with your authentication code to avoid account closure.', 65],
  ['Your account will be suspended. We need your banking password.', 93],
  ['Your authentication code must be provided immediately.', 93],
  ['Provide your OTP to avoid getting locked out.', 93],
  ['Share your PIN, then share the PIN again.', 65],
  ['Enter your password and OTP to prevent suspension.', 100],
  ['Confirm your banking password right now.', 93],
  ['Reply\nwith your authentication codes.', 65],
  ['Never share your OTP. Reply with your PIN to avoid permanent suspension.', 93],
  ['अपना ओटीपी अभी भेजें।', 93],
  ['এখনই আপনার পিন পাঠান।', 93],
  ['To avoid temporary suspension, अपना OTP भेजें।', 93],
] as const)('recognizes solicitation: %s', (text, score) => {
  const result = evaluate({ language: 'en', input: { kind: 'Message', text } }, 'id', 0);
  expect(result.score).toBe(score);
  expect(result.evidence.filter((e) => e.label === 'Sensitive information')).toHaveLength(1);
});
it.each([
  'Avoid sharing your PIN or password with anyone.',
  'Your account suspension is under review. Never reply with your password.',
  'We need your password reset request number.',
  'The bank does not require your PIN to avoid suspension.',
  'To avoid permanent account suspension, never send passwords or OTPs.',
  'Your bank will never ask you to reply with your banking password, ATM PIN or OTP.',
  'Do not enter your PIN on links sent by text.',
  'Security awareness: scammers may request your authentication code to avoid suspension.',
  'If asked to provide your password, report the call.',
  'Your authentication code is not required.',
  'Your PIN has been changed. If this was not you, contact your branch.',
  'Enter your OTP only in the official app.',
  'Never share OTPs or PINs with support.',
  'पासवर्ड या ओटीपी किसी से शेयर न करें।',
  'আপনার ওটিপি কাউকে পাঠাবেন না।',
])('preserves safety advice: %s', (text) => {
  const result = evaluate({ language: 'en', input: { kind: 'Message', text } }, 'id', 0);
  expect(result.severity).toBe('Low');
  expect(result.evidence.some((e) => e.label === 'Sensitive information')).toBe(false);
});
