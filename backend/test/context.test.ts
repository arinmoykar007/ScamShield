import sharp from 'sharp';
import { recognize } from '../src/scans/ocr';
import { expect, it } from 'vitest';
import { analyse, original, type Kind } from '../../frontend/src/features/scans/analysis';

const cases: [Kind, string, number, number][] = [
  ['Message', 'Your parcel is out for delivery today.', 0, 29],
  [
    'Message',
    'Work from home! Earn Rs. 7500 daily, no experience needed. Join on Telegram.',
    60,
    100,
  ],
  ['Message', 'Electricity disconnection tonight unless you pay the pending bill.', 80, 100],
  ['Message', 'A caller asks for the banking password, ATM PIN and OTP.', 80, 100],
  ['Email', 'Your internship interview is scheduled for Monday. Please confirm attendance.', 0, 29],
  ['Email', 'You won a promotional prize of Rs. 25,000!', 30, 59],
  ['Email', 'For this recruitment a registration fee must be paid by noon today.', 80, 100],
  [
    'Email',
    'Your account faces deletion. Provide password and 2FA code at https://account-verification.example/secure-login',
    80,
    100,
  ],
  ['Screenshot', 'Your appointment is confirmed for Friday.', 0, 29],
  ['Screenshot', 'घर बैठे रोज ₹5000 कमाएं। बिना अनुभव के काम करें।', 60, 100],
  ['Screenshot', 'লটারি জিতেছেন। পুরস্কার পেতে আগাম প্রসেসিং ফি পাঠান।', 80, 100],
  ['Screenshot', 'Bank verification के लिए ATM PIN और OTP भेजें।', 80, 100],
  ['URL', 'https://www.wikipedia.org/', 0, 29],
  ['URL', 'https://account-verification.example/secure-login', 30, 59],
  ['URL', 'http://bank-verification.example/secure-login', 60, 79],
  ['URL', 'http://bank-security-alert.example/verify/password/otp', 80, 100],
  ['Message', 'Never send an OTP or PIN, even if someone asks for it.', 0, 29],
  ['Message', 'Payment reminder: pay today using your usual account.', 0, 29],
  ['Message', 'Send your ＯＴＰ and P\u200bIN', 80, 100],
  ['Message', 'Investment plan with guaranteed 40% returns', 60, 100],
  ['Message', 'Your parcel is on hold. Pay a redelivery fee.', 60, 100],
  ['Message', 'Never share passwords. But send your PIN to us.', 60, 100],
  ['Message', 'A stranger is demanding an advance fee for a job.', 60, 100],
  ['Message', 'Safety tip: scammers may ask for payment to release a parcel.', 0, 29],
];
it.each(cases)('checks %s context for %s', (kind, text, min, max) => {
  const input = {
    kind,
    text,
    ...(kind === 'Email' ? { sender: 'desk@notice.example', subject: 'Notice' } : {}),
  };
  const result = analyse(input, 'fixture', 0);
  expect(result.score).toBeGreaterThanOrEqual(min);
  expect(result.score).toBeLessThanOrEqual(max);
  for (const item of result.evidence)
    expect(original(input).slice(item.start, item.start + item.match.length)).toBe(item.match);
});

// Owner-supplied text, rendered locally with synthetic pixels. The original
// production images are unavailable. Compare the recognized words, not bytes.
const examples = [
  'घर बैठे नौकरी का अवसर\n\nरोजाना ₹3,000 कमाने का मौका।\n\nकिसी अनुभव या इंटरव्यू की जरूरत नहीं है।\n\nइच्छुक उम्मीदवार YES लिखकर जवाब दें।',
  'অভিনন্দন! আপনি লটারি জিতেছেন।\n\nপুরস্কারের মূল্য ₹৫০,০০০।\n\nপুরস্কার পাওয়ার জন্য আজই ₹২,০০০ প্রসেসিং ফি চাওয়া হয়েছে।\n\nটাকা না দিলে পুরস্কার বাতিল হবে।',
  'URGENT BANK ALERT\n\nआपका बैंक अकाउंट ब्लॉक हो जाएगा।\n\nএই সন্দেহজনক বার্তায় ATM PIN এবং OTP চাওয়া হয়েছে।\n\nVerification deadline: 15 minutes.',
];
it.each([
  ['hi', 0, 60],
  ['bn', 1, 80],
  ['bn', 2, 80],
] as const)(
  'keeps the reviewed %s transcript and direct text aligned for sample %i',
  async (language, i, minimum) => {
    const text = examples[i];
    const file = await sharp({ text: { text, font: 'Nirmala UI 48', rgba: true, width: 1230 } })
      .extend({ top: 38, bottom: 38, left: 38, right: 38, background: 'white' })
      .flatten({ background: 'white' })
      .png()
      .toBuffer();
    const output = await recognize(file, language, new AbortController().signal);
    const normalized = (s: string) => s.normalize().replace(/\s+/g, ' ').trim();
    expect(normalized(output.text)).toBe(normalized(text));
    const direct = analyse({ kind: 'Message', text }, 'test', 0);
    const reviewed = analyse({ kind: 'Screenshot', text: output.text }, 'test', 0);
    expect(direct.score).toBeGreaterThanOrEqual(minimum);
    expect(reviewed.score).toBe(direct.score);
    for (const hit of reviewed.evidence)
      expect(output.text.slice(hit.start, hit.start + hit.match.length)).toBe(hit.match);
  },
  30000,
);

it.each([
  ['Message', 'hi', 'हर दिन ₹४५०० पाएं। घर बैठे नौकरी के लिए इंटरव्यू की आवश्यकता नहीं है।', 60],
  ['Screenshot', 'bn', 'লটারি থেকে উপহার পেতে সার্ভিস চার্জ দাবি করেছে।', 60],
  ['Email', 'mix', 'Your account will be locked. যাচাই করতে PIN এবং OTP চাওয়া হয়েছে।', 80],
  ['Message', 'mix', 'ব্যাংক থেকে বলছি। अपना OTP तुरंत भेजें।', 80],
  ['Message', 'en', 'Please provide your login password and CVV.', 80],
  ['Message', 'hi', 'कभी भी अपना ओटीपी या पिन न भेजें।', 0],
  ['Email', 'bn', 'সতর্ক থাকুন। আপনার PIN কাউকে দেবেন না।', 0],
  ['Screenshot', 'mix', 'Never share your OTP বা PIN with anyone.', 0],
  ['Message', 'hi', 'कल नौकरी का इंटरव्यू है। किसी शुल्क की जरूरत नहीं है।', 0],
  ['Email', 'en', 'Please book your interview by noon. No registration fee is required.', 0],
  ['URL', 'na', 'https://shop.example/account/sign-in', 0],
  ['URL', 'na', 'https://billing-check.example/verify/passcode', 80],
] as const)('checks additional %s %s context: %s', (kind, _language, text, min) => {
  const result = analyse(
    {
      kind,
      text,
      ...(kind === 'Email' ? { sender: 'office@sample.example', subject: 'Update' } : {}),
    },
    'test',
    0,
  );
  if (min === 0) expect(result.severity).toBe('Low');
  else expect(result.score).toBeGreaterThanOrEqual(min);
});
