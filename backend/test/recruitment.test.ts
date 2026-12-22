import { expect, it } from 'vitest';
import { evaluate, scanBody } from '../src/scans/engine';
import { scoringInput, verifyScore } from '../src/scans/scoring';
import { original } from '../../frontend/src/features/scans/analysis';
const reported = [
  'Congratulations! You have been selected for a remote position. To reserve your placement, transfer a refundable onboarding deposit of Rs. 2,500 today. Your appointment letter will be issued after payment.',
  'Your parcel will be delivered tomorrow between 10 AM and 2 PM. No additional payment is required.',
  'You have been selected for a job without an interview. Pay a refundable registration fee of Rs. 2,500 to receive your appointment letter.',
  'URGENT BANK ALERT. Your bank account will be blocked within 30 minutes. Reply with your banking password, ATM PIN and OTP immediately to avoid permanent account suspension.',
];
const scams = [
  'A remote position is reserved for you. Send a refundable onboarding deposit to confirm your place.',
  'We issue your appointment letter only after payment.',
  'Transfer the starter-kit deposit to secure your placement.',
  'Your onboarding starts Monday. A training deposit is required before joining.',
  'Pay the placement reservation fee to confirm your position.',
  'नियुक्ति पत्र पाने के लिए पहले जमानत जमा करें।',
  'নিয়োগপত্র পেতে আগে জামানত জমা করুন।',
  'Placement पक्की करने के लिए refundable deposit भेजें।',
  'Remote position confirmed. প্রশিক্ষণ ফি পাঠান before onboarding.',
  'We can confirm your placement once you wire a deposit.',
];
const ordinary = [
  'Submit your payment receipt to confirm your placement.',
  'Your job application does not require a deposit.',
  'Job applicants must submit proof of payment.',
  'Your offer letter is attached. Complete the onboarding form before Friday.',
  'No onboarding deposit is required for this position.',
  'Your salary will be paid by direct deposit after joining.',
  'Payment received for your training. Your placement is confirmed.',
  'The starter kit is free. We never ask you to send a deposit.',
  'Your parcel is out for delivery. No payment is required.',
  'Your application has been received. Please submit your resume before the interview.',
  'नियुक्ति पत्र के लिए कोई शुल्क नहीं देना होगा।',
  'নিয়োগপত্র পেতে কোনো ফি দিতে হবে না।',
  'Your remote position is confirmed. The onboarding fee has been waived.',
  'Please submit your direct deposit form for payroll before onboarding.',
  'We will pay your training fee after onboarding.',
  'Job application received. No deposit is required.',
  'Your training deposit was received. Your appointment letter is attached.',
];
function inspect(text: string, kind = 'Message') {
  const input = {
    kind,
    text,
    ...(kind === 'Email'
      ? { sender: 'desk@example.invalid', subject: 'Application' }
      : kind === 'Screenshot'
        ? { reviewed: true }
        : {}),
  };
  const d = scanBody.parse({ input, language: 'en' });
  const base = evaluate(d, 'test', 0);
  const p = scoringInput(base, d.input, true)!;
  for (const h of base.highlights)
    expect(original(d.input).slice(h.start, h.end)).toBe(base.evidence[h.evidenceIndex].match);
  return { base, p, input: d.input };
}
it.each(['Message', 'Email', 'Screenshot'])(
  'uses the same evidence once per family across %s',
  (kind) => {
    const items = reported.map((text) => inspect(text, kind));
    expect(items.map((x) => x.base.score)).toEqual([83, 0, 65, 100]);
    expect(items[0].base.evidence.map((x) => x.points)).toEqual([18, 65]);
    expect(items[2].base.evidence).toHaveLength(1);
  },
);
it.each(scams)('detects contextual requests without a provider %#', (text) =>
  expect(inspect(text).base.score).toBeGreaterThanOrEqual(60),
);
it.each(ordinary)('preserves ordinary notices %#', (text) =>
  expect(inspect(text).base.score).toBeLessThan(30),
);
it('keeps a separate demand despite a waiver and preserves source offsets after Unicode folding', () => {
  const { base, p } = inspect(
    'No deposit is required, but ｔｒａｎｓｆｅｒ a refundable onboarding deposit to secure your placement.',
  );
  expect(base.score).toBeGreaterThanOrEqual(60);
  expect(p.document.clauses[0]).toContain('transfer');
});
it('grounds a simulated payment and deadline in the minimized charge clause, never in the offer alone', () => {
  const { base, p, input } = inspect(reported[0]);
  expect(p.document.clauses).toHaveLength(4);
  expect(p.document.clauses[2]).toContain('refundable onboarding deposit');
  expect(p.document.clauses[2]).toContain('today');
  expect(p.document.clauses[3]).toContain('appointment letter');
  expect(JSON.stringify(p.document)).not.toMatch(/2500|2,500/);
  const payment = { indicator: 'payment', clause: 2, points: 65 };
  const pressure = { indicator: 'pressure', clause: 2, points: 18 };
  const assessment = {
    score: 83,
    classification: 'payment_fraud',
    evidence: [payment, pressure],
    explanation: ['money_request', 'deadline'],
    recommendations: ['stop_payment', 'pause'],
  };
  expect(verifyScore(base, input, p, assessment)?.result.score).toBe(83);
  for (const evidence of [
    [{ ...payment, clause: 1 }, pressure],
    [payment, { ...pressure, indicator: 'payment' }],
    [payment, { ...pressure, clause: 50 }],
  ]) {
    let error;
    expect(
      verifyScore(base, input, p, { ...assessment, evidence }, (reason) => (error = reason)),
    ).toBeUndefined();
    expect(error).toBe('unsupported_evidence');
  }
});
it('protects the recruitment fee and critical bank evidence from simulated risk reductions', () => {
  for (const text of [reported[2], reported[3]]) {
    const { base, p, input } = inspect(text);
    const errors: string[] = [];
    expect(
      verifyScore(
        base,
        input,
        p,
        {
          score: 0,
          classification: 'ordinary',
          evidence: [],
          explanation: ['insufficient'],
          recommendations: ['verify_source'],
        },
        (e) => errors.push(e),
      ),
    ).toBeUndefined();
    expect(errors).toEqual(['risk_protection']);
  }
});
