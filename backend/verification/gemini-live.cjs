// Standalone development process only. From backend after building:
// node --env-file=.env verification/gemini-live.cjs (offline)
// One-time --remaining-five continuation across the Pacific midnight reset.
if (require.main !== module || process.env.NODE_ENV !== 'development')
  throw Error('Local CLI only');
const { readFileSync, writeFileSync, appendFileSync } = require('node:fs');
const { join } = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const { configuration } = require('../dist/backend/src/config');
const { GeminiUsage } = require('../dist/backend/src/database');
const { evaluate, scanBody } = require('../dist/backend/src/scans/engine');
const { gemini, analyzeScan } = require('../dist/backend/src/scans/assist');
const { prepare, contextualRequest } = require('../dist/backend/src/scans/context');
const { original } = require('../dist/frontend/src/features/scans/analysis');
const { z } = require('zod');
const response = z.fromJSONSchema(contextualRequest.schema);
const cases = [
  [0, 'Message', 'en', 'Your parcel is out for delivery. No additional payment is required.'],
  [
    0,
    'Email',
    'en',
    'Internship applications are open. The institute does not request bank details during recruitment.',
  ],
  [1, 'Email', 'en', 'Account verification. Include your password in the reply.'],
  [
    1,
    'Email',
    'en',
    'Guaranteed remote job without an interview. Wire the processing fee to secure your seat.',
  ],
  [1, 'Message', 'hi', 'घर बैठे नौकरी के लिए पहले पंजीकरण शुल्क भेजें।'],
  [1, 'Message', 'bn', 'আপনি লটারি জিতেছেন। পুরস্কার পেতে প্রসেসিং ফি পাঠান।'],
  [1, 'Message', 'hi', 'कृपया attach your OTP here.'],
  [0, 'Message', 'bn', 'Payment received. আপনার আবেদন জমা হয়েছে।'],
];
const day = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(Date.now());
const ledger = join(__dirname, 'gemini-attempts.log');
const limit = 8;
const check = (condition) => {
  if (!condition) throw Error('Stopped');
};
let stage = 'configuration';
async function run() {
  const { uri, gemini: config } = configuration(process.env);
  check(
    new URL(uri).pathname === '/scamshield' &&
      config?.model === 'gemini-3.1-flash-lite' &&
      config.daily === 20 &&
      cases.length === limit,
  );
  const previous = 4;
  const batch = cases.slice(previous).map(([expected, kind, language, text], i) => {
    const input = {
      kind,
      text,
      ...(kind === 'Email' ? { sender: 'office@example.invalid', subject: 'Update' } : {}),
    };
    const data = scanBody.parse({ input, language, contextConsent: 'minimized-text-v1' });
    const base = evaluate(data, 'synthetic', 0);
    return { id: previous + i + 1, expected, data, base };
  });
  if (process.argv.length === 2) {
    console.log(batch.map(({ base }) => base.score));
    return;
  }
  const date = day();
  // Operator-reported 28-day maxima for the approved project. Snapshot only.
  const peak = { day: 15, minute: 3, tokens: 312 };
  stage = 'quota preflight';
  check(
    process.argv.length === 3 && process.argv[2] === '--remaining-five' && date === '2026-12-21',
  );
  check(peak.day + limit <= 500 && peak.minute + limit <= 15 && peak.tokens + 20000 <= 250000);
  stage = 'exclusive run ledger';
  const [stamp, ...lines] = readFileSync(ledger, 'utf8').trim().split('\n');
  const approval = JSON.parse(readFileSync(ledger + '.resume.log', 'utf8'));
  check(approval.date === date && approval.previous === 3 && approval.additional === 5);
  check(stamp === '2026-12-20' && lines.length === 2 * previous && batch.length === 4);
  for (let n = 1; n <= previous; n++) {
    const reservation = JSON.parse(lines[2 * n - 2]);
    const result = JSON.parse(lines[2 * n - 1]);
    check(reservation.attempt === n && result.id === n);
    check(
      n >= 3
        ? result.http === (n === 3 ? 0 : 503) && result.status === 'unavailable'
        : result.http === 200 && result.model,
    );
  }
  writeFileSync(ledger + '.after503.log', JSON.stringify({ date, previous, additional: 4 }), {
    flag: 'wx',
    mode: 0o600,
  });
  // Replace only the persistence operation in this disconnected CLI process.
  // No server imports this file. Reserve durably before every transport attempt.
  let reserved = previous,
    sent = previous,
    http = 0;
  GeminiUsage.updateOne = async (filter) => {
    check(
      filter._id === date &&
        day() === date &&
        reserved === sent &&
        reserved < limit &&
        reserved - approval.previous < approval.additional,
    );
    appendFileSync(ledger, JSON.stringify({ attempt: ++reserved, time: Date.now() }) + '\n', {
      flush: true,
    });
    return { acknowledged: true, modifiedCount: 1 };
  };
  const send = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    check(
      url ===
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent' &&
        options.method === 'POST' &&
        sent < limit &&
        sent + 1 === reserved,
    );
    sent++;
    const r = await send(url, options);
    http = r.status;
    return r;
  };
  const provider = gemini(config);
  for (const { id, expected, data, base } of batch) {
    if (id > 1) await wait(5100);
    stage = 'generation ' + id;
    http = 0;
    let raw;
    const start = performance.now();
    const result = await analyzeScan(base, data, new AbortController().signal, undefined, {
      async review(document, signal) {
        raw = await provider.review(document, signal);
        return raw;
      },
    });
    const ms = Math.round(performance.now() - start);
    const parsed = response.safeParse(raw);
    const source = original(data.input);
    const evidence = result.highlights.map((h) => source.slice(h.start, h.end));
    const parts = prepare(data.input).parts;
    const record = {
      id,
      expected,
      rules: base.score,
      http,
      ms,
      status: result.ai.status,
      model: parsed.success ? parsed.data : null,
      validated:
        result.method === 'hybrid'
          ? parsed.data.observations.map((o) => parts[o.clause].value.trim())
          : [],
      evidence,
      score: result.score,
      actual: Number(result.score >= 60),
    };
    console.log(JSON.stringify(record));
    appendFileSync(ledger, JSON.stringify(record) + '\n');
    const timeout = http === 0 && ms >= 6000 && result.ai.status === 'unavailable';
    check(
      sent === id &&
        (http === 503 ||
          timeout ||
          (http === 200 && raw != null && result.ai.status !== 'unavailable')),
    );
    if (http === 503 && id < limit) await wait(15000);
  }
}
run().catch(() => {
  console.error('Stopped at ' + stage);
  process.exitCode = 1;
});
