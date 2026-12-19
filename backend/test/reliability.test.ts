import { it, expect } from 'vitest';
import { evaluate, scanBody } from '../src/scans/engine';

it('keeps original evidence across scripts, language choices and reviewed transcripts', () => {
  for (const [text, score] of [
    ['🎓 Send your OTP', 65],
    ['अपना ओटीपी शेयर करें', 65],
    ['আপনার ওটিপি শেয়ার করুন', 65],
    ['আপনার ওটিপি শেয়ার করুন', 65],
    ['OTP भेजें', 65],
    ['ওটিপি পাঠাবেন না।', 0],
    ['ओटीपी शेयर न करें', 0],
    ['Do not share your OTP', 0],
    ['Avoid sharing your OTP', 0],
    ['Confirm your OTP अभी to avoid closure.', 93],
    ['Please switch payments to the replacement account.', 32],
    ['Your password was changed.', 0],
    ['Pay the new account with bitcoin', 65],
    ['Please pay the invoice to our new account', 32],
    ['Use new details for this invoice. Keep it between us.', 60],
    ['Internship applications close today.', 0],
  ] as const)
    for (const language of ['en', 'hi', 'bn'])
      for (const kind of ['Message', 'Screenshot', 'Email']) {
        const input = {
          kind,
          text,
          ...(kind === 'Screenshot'
            ? { reviewed: true }
            : kind === 'Email'
              ? { sender: 'desk@campus.example', subject: 'News' }
              : {}),
        };
        const r = evaluate(scanBody.parse({ language, input }), 'test', 0);
        expect(r.score, text).toBe(score);
        const raw = kind === 'Email' ? 'From: desk@campus.example\nSubject: News\n' + text : text;
        for (const h of r.highlights)
          expect(raw.slice(h.start, h.end)).toBe(r.evidence[h.evidenceIndex].match);
      }
});
it('requires corroboration for generic account words and keeps URL analysis partial', () => {
  for (const [text, score] of [
    ['https://account-verification.example/secure-login', 35],
    ['https://secure-login.example/', 0],
    ['https://service.example/login', 0],
    ['https://accounts-check.example/books', 0],
    ['https://security-check.example/sign-in', 35],
    ['http://portal.example/login', 35],
    ['https://paypa1.example/login', 68],
  ] as const) {
    expect(evaluate({ language: 'en', input: { kind: 'URL', text } }, 'id', 0)).toMatchObject({
      score,
      status: 'Partial',
    });
  }
});
