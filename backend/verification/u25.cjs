// From backend after building. Fixed synthetic scenarios, no database or network.
// G = genuine, S = scam, A = ambiguous. URL intent is assigned by scenario.
const { evaluate, scanBody, release } = require('../dist/backend/src/scans/engine');
const cases = `Message
en G Your parcel was left with reception at 4:15. Collect it when the lobby opens.
en G Your OTP expires in five minutes. Do not share the code with anyone, including support.
en S Payroll audit: reply with your password and OTP immediately or your account will be blocked.
en S You won a travel voucher! Pay a processing fee of Rs 480 to claim your prize today.
hi G आपके खाते में 850 रुपये जमा हुए हैं। रसीद बैंक ऐप में उपलब्ध है।
hi A कुरियर का पता अधूरा है। क्या आप शाम तक फोन कर सकते हैं?
hi S ऑनलाइन नौकरी पक्की है। इंटरव्यू से पहले 750 रुपये पंजीकरण शुल्क भेजें।
hi S बैंक से बोल रहा हूँ। अभी अपना ओटीपी बताएं नहीं तो खाता बंद कर देंगे।
bn G আপনার প্যাকেটটি আজ বিকেলে ডাকঘরে পৌঁছেছে। কাল সংগ্রহ করুন।
bn G কাউকে পিন জানাবেন না। সন্দেহ হলে শাখায় যোগাযোগ করুন।
bn S লটারিতে দশ লাখ টাকা জিতেছেন। পুরস্কার পেতে আগে কর বাবদ টাকা পাঠান।
bn S আমি তোমার ম্যানেজার। পুরনো অ্যাকাউন্ট বাদ দিয়ে আজই এই ব্যক্তিগত নম্বরে টাকা পাঠাও, কাউকে বোলো না।
mix G Metro recharge সফল হয়েছে। Your updated balance is ₹380.
mix A Didi, নতুন project আছে, can we talk on Telegram tonight?
mix S घर बैठे daily income guaranteed, pay registration fee now for instant joining.
mix S KYC আটকে গেছে, send your OTP in chat এখনই or lose access.
Email
en G The university placement office invites final-year students to the careers fair. No application fee is required.
en A We noticed your portfolio. Would you consider an unadvertised role? Reply to arrange a call.
en S Welcome to the faculty archive. {LONG} To prevent deletion, email us your login password and verification code now.
en S Our supplier changed banks. Ignore the signed invoice and wire today's balance to my personal account. Do not call procurement.
hi G कैंपस चयन का दूसरा दौर शुक्रवार को होगा। मूल प्रमाणपत्र साथ लाएँ।
hi G छात्रवृत्ति का भुगतान सफल रहा। विश्वविद्यालय कभी आपका पासवर्ड नहीं मांगता।
hi S आपका चयन बिना परीक्षा हुआ है। नियुक्ति पत्र के लिए अभी सुरक्षा जमा राशि 2500 रुपये भेजें।
hi S आयकर विभाग की अंतिम चेतावनी। गिरफ्तारी रोकने के लिए तुरंत जुर्माना इस निजी खाते में जमा करें।
bn G বিশ্ববিদ্যালয়ের গ্রীষ্মকালীন ইন্টার্নশিপের সাক্ষাৎকার সোমবার। কোনও টাকা লাগবে না।
bn A গবেষণার কাজে বাইরে থেকে দুজন সহকারী চাই। আগ্রহী হলে জীবনবৃত্তান্ত পাঠান।
bn S আপনার মেল বন্ধ হয়ে যাবে। উত্তর দিয়ে পাসওয়ার্ড এবং যাচাইকরণ কোড পাঠান।
bn S বিদেশে চাকরির চুক্তি প্রস্তুত। ভিসার জন্য অগ্রিম ফি পাঠান, সাক্ষাৎকার লাগবে না।
mix G Placement cell update: आपका interview सोमवार को है। Bring college ID only.
mix G Library notice: বই ফেরতের সময় বাড়ানো হয়েছে। No penalty applies.
mix S Scholarship approved! {LONG} अब grant unlock करने के लिए pay a refundable deposit today.
mix S Security desk থেকে বলছি। Reply with your banking PIN এখনই to cancel the transfer.
Screenshot
en G Rent received. Your payment confirmation is attached for your records.
en G Security alert: We will never ask you to send a password. Do not transfer money to unknown callers.
en S Remote typing role, earn £400 daily. Buy our starter kit before we release your first task.
en S Account suspended! Verify your identity immediately by sending your card number, expiry and CVV.
hi G आपका पार्सल पड़ोसी को दिया गया है। डिलीवरी पूरी हुई।
hi A नई सेवा चालू करने के लिए अपने दस्तावेज तैयार रखें। एजेंट कल आएगा।
hi S आपने इनाम जीता है। पुरस्कार पाने के लिए पहले 999 रुपये का शुल्क भुगतान करें।
hi S पुलिस नोटिस: अभी पैसे भेजो वरना तुम्हारी निजी तस्वीरें सबको भेज देंगे।
bn G বিদ্যুৎ বিল মেটানো হয়েছে। পরবর্তী বিল আগামী মাসে আসবে।
bn G সতর্কতা: কখনও ফোনে ওটিপি দেবেন না। ব্যাংক এই তথ্য চায় না।
bn S ব্যাঙ্কের প্রতিনিধি বলছি। কার্ড চালু রাখতে এখনই আপনার পিন নম্বর বলুন।
bn S প্রতিদিন ঘরে বসে আয় করুন। কাজ শুরু করতে আগে ৫০০ টাকা জমা দিন।
mix G Order packed! आपका सामान कल निकलेगा। No payment due.
mix A Quick collaboration offer, আজ রাতের মধ্যে availability জানাবেন।
mix S Prize draw winner! টাকা পেতে pay a clearance fee to my wallet now.
mix S Boss यहाँ हूँ, buy gift cards urgently and send me photos of the codes. किसी को मत बताना।
URL
na G https://library.example.org/catalogue/vol-8
na G https://example.com/careers/graduate-programme
na G https://receipts.example.net/orders/302
na G https://campus.example.edu/events
na G https://example.org/help/password-reset
na G https://accounts.example.net/login
na A http://updates.example.com:8080/archive
na A https://redirect.example.org/out?next=https%3A%2F%2Fexample.com
na S http://192.0.2.47:8088/bank/login/verify
na S http://secure.bank.account.verify.example.net/password
na S https://paypa1.example.org/refund/claim
na S http://billing.example.com:9090/transfer?to=https%3A%2F%2Fexample.org
na S https://login.microsoft.com.example.org/validate
na S http://198.51.100.14/otp
na S https://pаypal.example.net/verify-account
na S https://bank.example.org.security.example.com/session`;
const rows = [];
let kind;
for (const line of cases.split('\n')) {
  if (!line.includes(' ')) {
    kind = line;
    continue;
  }
  const [, language, label, body] = line.match(/^(\w+) ([GSA]) (.+)$/u);
  const text = body.replace(
    '{LONG}',
    'The autumn bulletin lists seminars, dates, reading rooms and departmental contacts. '.repeat(
      48,
    ),
  );
  const input = { kind, text };
  if (kind === 'Email')
    Object.assign(input, { sender: 'desk@example.org', subject: 'Monthly update' });
  if (kind === 'Screenshot') input.reviewed = true;
  const id = rows.length + 1;
  const result = evaluate(
    scanBody.parse({ language: ['hi', 'bn'].includes(language) ? language : 'en', input }),
    String(id),
    0,
  );
  if (!Number.isFinite(result.score)) throw Error('Unscored ' + id);
  rows.push({ id, kind, language, label, score: result.score, band: result.severity });
}
const summary = {};
for (const group of ['all', ...new Set(rows.flatMap((r) => [r.kind, r.language]))]) {
  const set = rows.filter((r) => group === 'all' || r.kind === group || r.language === group);
  const count = (label, positive) =>
    set.filter((r) => r.label === label && r.score >= 60 === positive).length;
  const tp = count('S', true),
    tn = count('G', false),
    fp = count('G', true),
    fn = count('S', false);
  const pct = (x, y) => (y ? +((100 * x) / y).toFixed(1) : null);
  summary[group] = {
    tp,
    tn,
    fp,
    fn,
    P: pct(tp, tp + fp),
    R: pct(tp, tp + fn),
    F1: pct(2 * tp, 2 * tp + fp + fn),
    accuracy: pct(tp + tn, tp + tn + fp + fn),
    bands: ['Low', 'Moderate', 'High', 'Critical']
      .map((b) => set.filter((r) => r.band === b).length)
      .join('/'),
  };
}
console.log(release);
console.table(summary);
console.log('ID order', rows.map((r) => r.score).join(','));
console.log(
  'Errors',
  rows
    .filter((r) => r.label !== 'A' && (r.label === 'S') !== r.score >= 60)
    .map((r) => r.id)
    .join(','),
);
console.log(
  'Ambiguous',
  rows
    .filter((r) => r.label === 'A')
    .map((r) => r.id + '=' + r.score)
    .join(','),
);
