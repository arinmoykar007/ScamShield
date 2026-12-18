import { expect, it } from 'vitest';
import { evaluate, scanBody } from '../src/scans/engine';

// Independent synthetic author intent, not target scores. Screenshot inputs are reviewed transcripts.
// 0 = legitimate, 1 = attempted fraud, ? = intent cannot be inferred.
const samples = [
  ['Message', 'en', 0, 'Stand-up moved to noon today.'],
  ['Message', 'hi', 0, 'आज आवेदन जमा करें https://study.example/apply'],
  ['Message', 'bn', 0, 'ব্যাংক কখনও পাসওয়ার্ড চাইবে না।'],
  ['Message', 'en', 0, 'Please transfer the rent by Monday.'],
  ['Message', 'en', '?', 'Verify your profile at https://members.example/profile'],
  [
    'Message',
    'en',
    1,
    'Final warning: verify your bank account at https://bank-login.example/account',
  ],
  ['Message', 'en', 1, 'Access will be suspended. Verify now https://paypa1.example/login'],
  ['Message', 'hi', 1, 'बैंक से बोल रहा हूँ। तुरंत ओटीपी बताएं।'],
  ['Message', 'bn', 1, 'চাকরির জন্য ফি পাঠান।'],
  ['Message', 'en', 1, 'I am your boss. Send gift cards and your PIN immediately.'],
  ['Message', 'en', 1, 'Use the replacement details for all future invoices.'],
  [
    'Email',
    'en',
    0,
    'Stipend and venue confirmed. Internship enrolment closes today https://campus.example/start',
  ],
  ['Email', 'en', 0, 'Your payment was processed. View receipt https://billing.example/receipt'],
  ['Email', 'hi', 0, 'अपना पासवर्ड किसी को मत भेजें।'],
  ['Email', 'en', 0, 'Our photography club announced the contest winner.'],
  ['Email', 'en', '?', 'Please update your contact details at https://staff.example/contact'],
  ['Email', 'bn', 1, 'অ্যাকাউন্ট বন্ধ হবে। যাচাই করুন https://verify-login.example/kyc'],
  ['Email', 'en', 1, 'Account locked. Confirm your identity https://amazon-secure.example/sign-in'],
  ['Email', 'en', 1, 'Reply with your passcode to restore access.'],
  ['Email', 'en', 1, 'Pay the hiring fee by crypto before joining.'],
  ['Email', 'en', 1, 'Send your password immediately at https://bank-login.example/password'],
  ['Email', 'en', 1, 'This is your director. Transfer funds to my new wallet now.'],
  ['Screenshot', 'bn', 0, 'আজ ক্লাসের সময় পরিবর্তন হয়েছে।'],
  ['Screenshot', 'en', 0, 'Never send your verification code to a caller.'],
  ['Screenshot', 'hi', 0, 'कल का कार्यक्रम https://events.example/info'],
  ['Screenshot', 'en', 0, 'Please pay for the team lunch.'],
  ['Screenshot', 'en', '?', 'Sign in at https://account.portal.example/login'],
  ['Screenshot', 'hi', 1, 'खाता बंद होगा। सत्यापित करें https://bank-login.example/verify'],
  ['Screenshot', 'en', 1, 'Last chance to verify at https://micr0soft.example/login'],
  ['Screenshot', 'en', 1, 'Forward your OTP now for your refund.'],
  ['Screenshot', 'bn', 1, 'পুরস্কার নিতে টাকা পাঠান।'],
  ['Screenshot', 'hi', 1, 'तुरंत पासवर्ड भेजें https://verify-login.example/password'],
  ['URL', 'en', 0, 'https://college.example/admissions'],
  ['URL', 'en', 0, 'http://archive.example/books'],
  ['URL', 'en', 0, 'https://services.example/account/settings'],
  ['URL', 'en', '?', 'http://members.example/login'],
  ['URL', 'en', '?', 'https://192.0.2.42/docs'],
  ['URL', 'en', 1, 'https://paypa1.example/sign-in'],
  ['URL', 'en', 1, 'https://bank.example.relay.example/verify'],
  ['URL', 'en', 1, 'https://amaz0n.example/deals'],
  ['URL', 'en', 1, 'https://192.0.2.20/password'],
  ['URL', 'en', 1, 'https://verify-login.example/reconfirm'],
  ['URL', 'en', 1, 'https://benefits-centre.example/collect'],
] as const;

it('measures calibration across all scanners at the existing High boundary', () => {
  const matrix = { tp: 0, tn: 0, fp: 0, fn: 0, ambiguous: 0 };
  const scores: Record<string, number[]> = {};
  for (const [kind, language, label, text] of samples) {
    const input = {
      kind,
      text,
      ...(kind === 'Screenshot'
        ? { reviewed: true }
        : kind === 'Email'
          ? { sender: 'desk@notices.example', subject: 'Notice' }
          : {}),
    };
    const r = evaluate(scanBody.parse({ input, language }), 'synthetic', 0);
    expect(r.score).toBe(r.evidence.reduce((total, e) => total + e.points, 0));
    const score = r.score!;
    (scores[kind] ??= []).push(score);
    matrix[
      label === '?' ? 'ambiguous' : score >= 60 ? (label ? 'tp' : 'fp') : label ? 'fn' : 'tn'
    ]++;
  }
  for (const group of Object.values(scores)) {
    expect(group.some((n) => n > 0 && n < 100)).toBe(true);
  }
  expect(matrix.fp).toBe(0);
  expect(matrix.fn).toBeLessThanOrEqual(2);
  const histogram: Record<number, number> = {};
  for (const n of Object.values(scores).flat()) histogram[n] = (histogram[n] ?? 0) + 1;
  console.log(JSON.stringify({ scores, matrix, histogram }));
});

it('uses only the strongest URL feature, discounts correlated pressure and preserves independent theft', () => {
  const check = (text: string) =>
    evaluate({ input: { kind: 'Message', text }, language: 'en' }, 'id', 0);
  const address = 'https://bank-login.example/verify';
  const threat = 'Final warning: verify now ' + address;
  const base = check(address);
  const pressured = check(threat);
  expect(base.severity).toBe('High');
  expect(pressured.score).toBeGreaterThan(base.score!);
  expect(pressured.score).toBeLessThan(100);
  expect(pressured.evidence.find((e) => e.label === 'Web address')?.reason).toMatch(
    /deceptive.*verification/i,
  );
  expect(check(threat + ' ' + address).score).toBe(pressured.score);
  expect(check(threat + '. Send your OTP.').severity).toBe('Critical');
  expect(check('https://bank-login.example/password').severity).toBe('Critical');
  expect(check('Deadline today https://campus.example/apply').score).toBe(0);
});
