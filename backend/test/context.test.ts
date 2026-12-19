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
