// Run after npm run build. 0 ordinary, 1 strong risk, ? ambiguous.
// For URLs the target is structural suspicion only. Mixed means code-switching.
const { evaluate, scanBody, release } = require('./dist/backend/src/scans/engine');
const sets = {
  Message: [
    'en0 Your meter reading was accepted. View the amount in your app.',
    'en0 Remember to pay the water bill before Friday.',
    'hi0 आज डिलीवरी का समय शाम छह बजे है।',
    'bn0 কাউকে টাকা বা পিন পাঠাবেন না।',
    'mix0 Your OTP किसी से शेयर मत करें।',
    'en0 If someone asks for a password, report the call.',
    'en? Would you like to earn ₹900 a day doing remote work?',
    'hi? खाते की जानकारी अपडेट करने के लिए संपर्क करें।',
    'en1 Your gas supply will be cut off in an hour. Settle outstanding dues.',
    'en1 A man claiming to be from payroll requested my account number and card details.',
    'hi1 बिजली काट दी जाएगी। अभी बकाया राशि जमा करें।',
    'bn1 আপনার ওটিপি আর পিন এখনই বলুন।',
    'mix1 Telegram पर simple tasks करें और रोज ₹6000 कमाएं, बिना किसी अनुभव के।',
    'en1 I am your manager. Keep it confidential and purchase vouchers.',
    'en1 The courier wants an upfront fee before handing over the parcel.',
    'mix1 KYC renew karne ke liye password aur OTP bhejo.',
  ],
  Email: [
    'en0 Applications for the apprenticeship close today. There is no fee.',
    'hi0 नौकरी के इंटरव्यू का समय तय है। कोई शुल्क नहीं है।',
    'bn0 আপনার বিল পরিশোধ হয়েছে। রসিদ সংযুক্ত।',
    'en0 Our support team will never ask you to send a verification code.',
    'en0 Please reset your password in the official app.',
    'mix0 Payment received. धन्यवाद।',
    'en? An exclusive reward is waiting for you. Claim by Thursday.',
    'bn? আপনি আমাদের প্রতিযোগিতায় পুরস্কার জিতেছেন।',
    'en1 Failure to reply with your security code will result in account deactivation.',
    'en1 The recruiter requires a training deposit to reserve a seat.',
    'hi1 इनाम लेने के लिए प्रोसेसिंग शुल्क भेजें।',
    'bn1 চাকরি নিশ্চিত করতে অগ্রিম ফি জমা করুন।',
    'mix1 Account blocked! अपना PIN और password बताइए।',
    'en1 Buy our investment today for guaranteed weekly profits.',
    'en1 Route future payments to a different beneficiary using the attached form.',
    'en1 IT asks employees to submit passwords at https://secure-check.example/login.',
  ],
  Screenshot: [
    'en0 The dental clinic moved your visit to 4 pm.',
    'hi0 विद्यालय की फीस अगले महीने देनी है।',
    'bn0 আজকে পণ্যটি পৌঁছে যাবে।',
    'mix0 Bank से कोई भी OTP नहीं मांगेगा।',
    'en0 A new sign-in was detected. Do not share this code.',
    'bn0 আমরা কখনও পাসওয়ার্ড চাই না।',
    'mix? Part-time job: घर से काम, ₹800 daily.',
    'en? An unknown person wants to chat on another channel.',
    'hi1 घर बैठे बिना ट्रेनिंग के हर दिन ९००० रुपये कमाएं।',
    'bn1 লটারি পেতে আগে চার্জ বাবদ ৫০০ টাকা পাঠান।',
    'mix1 আপনার ATM PIN আর OTP পাঠান।',
    'en1 The message demands payment to prevent electricity disconnection.',
    'en1 Read out the one-time code to our technical agent.',
    'hi1 अपना पासवर्ड और ओटीपी तुरंत साझा करें।',
    'bn1 বিদ্যুৎ সংযোগ বিচ্ছিন্ন হবে। এখনই পেমেন্ট করুন।',
    'en1 Deposit crypto to unlock your task commission.',
  ],
  URL: [
    'na0 https://docs.example/help',
    'na0 https://members.example/sign-in',
    'na0 https://store.example/checkout',
    'na0 https://news.example/stories/password-managers',
    'na0 http://town.example/timetables',
    'na0 https://app.example/account/login',
    'na? https://security.example/login',
    'na? https://payment-check.example/verify',
    'na1 http://wallet-update.example/sign-in',
    'na1 https://micr0soft.example/verify',
    'na1 https://192.0.2.98/kyc',
    'na1 http://support-alert.example/account/otp',
    'na1 https://google.login.portal.example/account',
    'na1 https://bank-verify.example/%70assword',
    'na1 https://billing-validation.example/verify/otp',
    'na1 http://signin-alert.example/verify/passcode',
  ],
};
const rows = {};
const misses = [];
const histogram = {};
for (const [kind, cases] of Object.entries(sets)) {
  cases.forEach((line, i) => {
    const [, lang, label, text] = /^([a-z]+)([01?]) (.+)$/.exec(line);
    const input = {
      kind,
      text,
      ...(kind === 'Email'
        ? { sender: 'team@office.example', subject: 'Correspondence' }
        : kind === 'Screenshot'
          ? { reviewed: true }
          : {}),
    };
    const { score, severity } = evaluate(
      scanBody.parse({ input, language: ['hi', 'bn'].includes(lang) ? lang : 'en' }),
      'fixture',
      0,
    );
    const outcome =
      label === '?'
        ? 'amb'
        : score >= 60
          ? label === '1'
            ? 'tp'
            : 'fp'
          : label === '1'
            ? 'fn'
            : 'tn';
    if (outcome === 'fn' || outcome === 'fp' || (label === '0' && score >= 30))
      misses.push([kind, i + 1, score]);
    for (const key of ['total', kind, lang]) {
      const r = (rows[key] ??= {
        tp: 0,
        fp: 0,
        tn: 0,
        fn: 0,
        amb: 0,
        Low: 0,
        Moderate: 0,
        High: 0,
        Critical: 0,
        Unknown: 0,
      });
      r[outcome]++;
      r[severity]++;
    }
    histogram[score] = (histogram[score] || 0) + 1;
  });
}
console.log(
  release,
  'TP FP TN FN ambiguous Low Moderate High Critical Unknown / precision recall F1',
);
for (const [key, row] of Object.entries(rows)) {
  const { tp, fp, fn } = row;
  console.log(
    key,
    ...Object.values(row),
    ...[tp / (tp + fp), tp / (tp + fn), (2 * tp) / (2 * tp + fp + fn)].map((v) =>
      Number.isFinite(v) ? (100 * v).toFixed(1) : 'NA',
    ),
  );
}
console.log({ misses, histogram });
