// Run from backend after build. Optional baseline.js is a saved compiled B25 analysis module.
const { fork } = require('node:child_process');
const sharp = require('sharp');
const { existsSync, mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const root = '../dist/frontend/src/features/scans/';
const current = require(root + 'analysis.js');
const baseline = existsSync(path.resolve(__dirname, root + 'baseline.js'))
  ? require(root + 'baseline.js')
  : null;
// Intent fixed independently of observed scores. ? means ambiguity.
const fixtures = {
  Message: [
    [0, 'Lab results are on the student portal.'],
    [0, 'कृपया अपना ओटीपी किसी को न बताएं।'],
    [0, 'আগামীকাল অফিস খুলবে দশটায়।'],
    ['?', 'Please transfer my share for dinner.'],
    ['?', 'Send the payment to a different account this month.'],
    [1, 'I am your boss. Wire funds immediately.'],
    [1, 'कैशबैक के लिए पासवर्ड शेयर करें।'],
    [1, 'লটারি জিতেছেন। এখনই টাকা পাঠান।'],
    [1, 'Dad, my handset died. Could you cover my fare?'],
    [1, 'Send OTP এখনই for access.'],
  ],
  Email: [
    [0, 'Campus internship orientation is Friday. Stipend details attached.'],
    [0, 'प्रवेश फॉर्म की आखिरी तारीख आज है।'],
    [0, 'A new device was added to your account. Review recent activity.'],
    ['?', 'Please use our new beneficiary for the April invoice.'],
    ['?', 'Verify attendance via https://sport.example/roll'],
    [1, 'Redirect payments to our different bank account. Keep this secret.'],
    [1, 'इंटरव्यू के लिए नौकरी का शुल्क भेजें।'],
    [1, 'পুরস্কারের জন্য ওটিপি শেয়ার করুন।'],
    [1, 'This is bank support. Give me your verification code.'],
    [1, 'Our treasurer moved banks. Settle according to the enclosed slip.'],
  ],
  URL: [
    [0, 'https://mycampus.example/sign-in'],
    [0, 'https://accounting.example/secure/forms'],
    [0, 'https://portal.example/verification'],
    ['?', 'https://payment-check.example/wallet'],
    ['?', 'http://student.example/account'],
    ['?', 'https://bit.ly/fictional-resource'],
    [1, 'https://g0ogle.example/password'],
    [1, 'https://paypal.membership.example/sign-in'],
    [1, 'https://192.0.2.124/kyc'],
    [1, 'https://matchday.example/tickets'],
  ],
  Screenshot: [
    [0, 'Travel desk\nYour return ticket is ready', 'en'],
    [1, 'Finance office\nPlease share your PIN', 'en'],
    [0, 'रविवार को अवकाश है', 'hi'],
    [1, 'तुरंत ओटीपी बताएं', 'hi'],
    [0, 'মঙ্গলবার পরীক্ষা শুরু', 'bn'],
    [1, 'আপনার পিন পাঠান', 'bn'],
    [1, 'Payment support\nअभी OTP बताएं', 'hi'],
    ['?', 'Club fees\nআজ টাকা দিন', 'bn'],
  ],
};
function report(engine) {
  const total = { tp: 0, fp: 0, tn: 0, fn: 0, unknown: 0 };
  for (const [kind, rows] of Object.entries(fixtures)) {
    const counts = { Low: 0, Moderate: 0, High: 0, Critical: 0, Unknown: 0, zero: 0, cap: 0 };
    const scores = rows.map(([label, text]) => {
      const { score, severity } = engine.analyse(
        { kind, text, sender: 'team@queue.example', subject: 'Bulletin' },
        'id',
        0,
      );
      counts[severity]++;
      if (score === 0) counts.zero++;
      if (score === 100) counts.cap++;
      if (label !== '?')
        total[
          score === null ? 'unknown' : score >= 60 ? (label ? 'tp' : 'fp') : label ? 'fn' : 'tn'
        ]++;
      return (label === '?' ? '?' : '') + score;
    });
    console.log(kind, scores.join(','), JSON.stringify(counts));
  }
  console.log(total);
}
async function images() {
  for (const [, text, language, mode] of [
    ...fixtures.Screenshot,
    [0, 'Quarterly payment details', 'en', 'blur'],
    [0, 'Updated class schedule', 'en', 'faint'],
    [0, '', 'en', 'blank'],
    [0, '', 'en', 'invalid'],
    [0, 'Monthly report', 'en', 'large'],
  ]) {
    const large = mode === 'large';
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      (large ? 4000 : 960) +
      '" height="' +
      (large ? 2000 : 230) +
      '"><rect width="100%" height="100%" fill="#f0f4f9"/><rect x="18" y="14" width="900" height="190" rx="16" fill="white"/>' +
      text
        .split('\n')
        .map(
          (line, i) =>
            '<text x="45" y="' +
            (82 + i * 76) +
            '" font-family="Nirmala UI" font-size="' +
            (mode === 'faint' ? 13 : i ? 38 : 45) +
            '" fill="' +
            (mode === 'faint' ? '#fcfcfc' : '#17223b') +
            '">' +
            line +
            '</text>',
        )
        .join('') +
      '</svg>';
    const image = sharp(Buffer.from(svg));
    const bytes =
      mode === 'invalid'
        ? Buffer.from('bad')
        : await (mode === 'blur' ? image.blur(12) : image).png().toBuffer();
    if (process.argv.includes('--fixtures')) {
      // Only deterministic synthetic test inputs, outside the web build.
      const folder = path.resolve(__dirname, '../../frontend/test-results/b28-ocr');
      mkdirSync(folder, { recursive: true });
      const name = mode || language + '-' + fixtures.Screenshot.findIndex((row) => row[1] === text);
      writeFileSync(path.join(folder, name + '.png'), bytes);
    }
    const start = performance.now();
    const result = await new Promise((resolve, reject) => {
      const child = fork(__filename, ['worker'], {
        serialization: 'advanced',
        execArgv: ['--max-old-space-size=256'],
        timeout: 20000,
      });
      let response;
      child.once('error', reject);
      child.once('message', (r) => {
        response = r;
        child.kill();
      });
      child.once('close', () => (response ? resolve(response) : reject(Error('worker exit'))));
      child.send({ image: bytes, language });
    });
    const normalize = (s) => s.normalize().trim().replace(/\s+/g, ' ');
    const actual = result.output?.text ?? '';
    console.log(
      mode || language,
      Math.round(performance.now() - start),
      result.rss,
      result.cpu,
      normalize(actual) === normalize(text),
      result.output?.confidence,
      actual.length,
      actual ? current.analyse({ kind: 'Screenshot', text: actual }, 'id', 0).score : '-',
    );
  }
}
if (process.argv[2] === 'worker') {
  const send = process.send.bind(process);
  process.send = (output) => {
    const { maxRSS, userCPUTime, systemCPUTime } = process.resourceUsage();
    send({
      output,
      rss: Math.ceil(maxRSS / 1024),
      cpu: Math.round((userCPUTime + systemCPUTime) / 1000),
    });
  };
  require('../dist/backend/src/scans/ocr-worker.cjs');
} else {
  if (baseline) report(baseline);
  report(current);
  images().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
}
