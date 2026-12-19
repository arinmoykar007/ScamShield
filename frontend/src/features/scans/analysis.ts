import { riskFor } from '../../components/shared/risk/risk';

export const kinds = ['Message', 'Email', 'Screenshot', 'URL'] as const;
export type Kind = (typeof kinds)[number];
export type Input = { kind: Kind; text: string; sender?: string; subject?: string };
export const maxBytes = 5 * 1024 * 1024;
// Leave room for multipart framing under the hosted function body limit.
export const liveUploadBytes = 4 * 1024 * 1024;
export function validate({ kind, text, sender, subject }: Input) {
  if (kind === 'Email') {
    if (!sender || sender.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender.trim()))
      return 'Enter a valid sender address.';
    if (!subject?.trim() || subject.length > 200) return 'Enter a subject of up to 200 characters.';
  }
  if (!text.trim() || text.length > 5000) return 'Enter content of up to 5,000 characters.';
  if (kind === 'URL') {
    const error = 'Enter a complete http:// or https:// address without credentials or spaces.';
    if (!/^https?:\/\/[^/\s?#]/i.test(text) || /[\s\\]/.test(text)) return error;
    try {
      const u = new URL(text);
      if (
        u.username ||
        u.password ||
        !u.hostname.includes('.') ||
        u.hostname.split('.').some((p) => !p)
      )
        return error;
    } catch {
      return error;
    }
  }
  return '';
}
export function original(input: Input) {
  return input.kind === 'Email'
    ? ['From: ' + input.sender, 'Subject: ' + input.subject, input.text].join('\n')
    : input.text;
}
// Each weight is a ceiling. Only the strongest occurrence per family contributes.
export const rules = [
  [
    'Urgent language',
    28,
    /\b(?:urgent(?:ly)?|immediately|act now|right now|now|suspend\w*|blocked|locked|last chance|final warning|keep (?:this|it) secret|keep it between us|abhi)\b|तुरंत|अभी|बंद हो|এখনই|বন্ধ হবে/i,
    'Time pressure can discourage verification.',
  ],
  [
    'Sensitive information',
    65,
    /\b(?:passwords?|otp|pin|cvv|verification code|one[- ]time (?:code|password)|passcode|bank details|seed phrase)\b|पासवर्ड|ओटीपी|पिन|পিন|ওটিপি|পাসওয়ার্ড|পাসওয়ার্ড/i,
    'Never share passwords or one-time codes.',
  ],
  [
    'Identity claim',
    32,
    /\b(?:i am|i'm|this is|calling from|on behalf of|new number|bank se|your (?:boss|manager|director|ceo))\b|बैंक से|ব্যাংক থেকে/i,
    'A familiar name does not establish identity.',
  ],
  [
    'Payment request',
    65,
    /\b(?:pay|payments?|transfer|wire|gift cards?|vouchers?|crypto|money|funds|deposit|fees?|wallet|bitcoin|upi|invoices?)\b|भुगतान|शुल्क|फीस|पैसे|টাকা|ফি(?=\s|$)/i,
    'Confirm payment requests through a trusted channel.',
  ],
  [
    'Prize offer',
    18,
    /\b(?:prize|winner|lottery|reward|won)\b|इनाम|পুরস্কার/i,
    'Unexpected offers may be used as bait.',
  ],
  ['Web address', 80, /https?:\/\/[^\s<>"']+/i, 'The destination has not been checked.'],
] as const;

const request =
  /\b(?:send|share|provide|enter|reply with|tell|confirm|submit|give|forward|disclose|text|bhejo|batao|pathan|din|karo)\b|भेज|बताए|बताय|साझा कर|शेयर कर|बताइ|दें|दर्ज करें|দিন|পাঠা|বলুন|জানান|শে(?:য়|য়)ার কর/i;
const protective =
  /\b(?:never|do not|don't|don’t|must not|should not|will not|won't|avoid(?!\s+(?:closure|suspension|deactivation|penalties|being blocked|account lock))|mat|na kare|no need to)\b|(?:^|\s)न (?:दें|भेज|करें|बता)|मत |नहीं|(?:^|\s)না(?:\s|[।.!?,]|$)|নয়/i;
const recruitment =
  /\b(?:job|hiring|internship|recruitment|interview|joining|employment|naukri|refund|prize|winner|lottery|reward|release|winnings)\b|नौकरी|इनाम|চাকরি|পুরস্কার/i;
const demand =
  /\b(?:pay|transfer|wire|buy|purchase|send|deposit|pathan|bhejo|karo)\b|भेज|जमा करें|भुगतान करें|পাঠা|দিন/i;
const threat =
  /suspend|blocked|locked|last chance|final warning|secret|keep it between us|बंद हो|বন্ধ হবে/i;
const verification = /\b(?:verify|login|sign in|unlock|update|confirm|kyc)\b|सत्यापित|যাচাই/i;

export function misleadingHost(host: string) {
  return (
    /(?:paypa1|g[o0]0gle|g0ogle|micr[o0]s[o0]ft-|micr0soft|g[o0]{2}g[l1]e-|amaz0n|(?:paypal|microsoft|google|amazon)[.-](?:secure|login|verify))/.test(
      host,
    ) ||
    /(?:^|\.)(?:bank|paypal|google|amazon|microsoft)\.[^.]+\.[^.]+\./.test(host) ||
    /(?:^|[.-])bank-(?:login|verify|secure)(?:[.-]|$)/.test(host)
  );
}
export const sensitivePath = /login|verify|password|account|sign[-_]?in|reconfirm|kyc/i;
export const shortHost = /(^|\.)(bit\.ly|t\.co|tinyurl\.com|is\.gd|shorturl\.at)$/;
export function readablePath(path: string) {
  return path.replace(/%([a-f\d]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}
// Alternative explanations for a single destination, never additive bonuses.
export const linkSignals = {
  prompt: [32, 'The message directs you to a link for verification or under threat.'],
  hidden: [30, 'A short, numeric or encoded address makes the destination harder to identify.'],
  account: [35, 'A sensitive path uses HTTP or an account-related subdomain.'],
  compound: [35, 'A hyphenated account prompt in the host accompanies a sensitive path.'],
  disguise: [60, 'The address could disguise the actual host or imitate a trusted name.'],
  opaqueLogin: [65, 'A sensitive path appears on a numeric or encoded host.'],
  lure: [
    65,
    'The address combines an account or payment path with pressure or a brand in a subdomain.',
  ],
  login: [68, 'The host looks deceptive and the path suggests sign-in, verification or payment.'],
  secret: [80, 'A deceptive address contains a password or one-time code path.'],
} as const;
type LinkSignal = (typeof linkSignals)[keyof typeof linkSignals];

function linkSignal(raw: string): LinkSignal | undefined {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return;
  }
  const host = url.hostname.replace(/\.$/, '');
  const path = readablePath(url.pathname);
  const sensitive = sensitivePath.test(path) || /payment|refund|wallet/i.test(path);
  if (
    url.username ||
    url.password ||
    misleadingHost(host) ||
    (sensitive && /(?:^|\.)verify-(?:login|signin|password)(?:\.|$)/.test(host))
  ) {
    if (/(?:^|[/_-])(?:password|otp|passcode)(?:[/_.-]|$)/i.test(path)) return linkSignals.secret;
    return sensitive ? linkSignals.login : linkSignals.disguise;
  }
  if (/^\d+(?:\.\d+){3}$|(?:^|\.)xn--/.test(host))
    return sensitive ? linkSignals.opaqueLogin : linkSignals.hidden;
  const brandSubdomain =
    /(?:^|\.)(?:paypal|microsoft|google|amazon|bank)\.[^.]+\.[a-z]+$/.test(host) &&
    !/\.(?:co|com|org|net)\.[a-z]{2}$/.test(host);
  if (sensitive && (brandSubdomain || /urgent|suspend|blocked/i.test(path)))
    return linkSignals.lure;
  if (
    sensitive &&
    (url.protocol === 'http:' || /^(?:login|verify|security|payment|account)\./.test(host))
  )
    return linkSignals.account;
  if (
    sensitive &&
    /(?:^|\.)(?:accounts?|secure|payment|security|verify)-(?:login|verification|verify|secure|check)(?:\.|$)/.test(
      host,
    )
  )
    return linkSignals.compound;
  if (shortHost.test(host)) return linkSignals.hidden;
}

// Negation applies to one instruction. Look across adjacent clauses only for
// corroborating evidence such as a job offer preceding a request for money.
function contextWeight(index: number, match: string, phrase: string, nearby: string) {
  // Normalize context only. Evidence offsets refer to the original UTF-16 text.
  phrase = phrase.normalize('NFC');
  const instruction = phrase.replace(/\b(?:do not|don't|never) (?:delay|wait|hesitate)\b/gi, '');
  if (
    protective.test(instruction) ||
    /how to|someone asks|scammers? (?:may |will )?ask|example of|beware of|fraud awareness/i.test(
      instruction,
    )
  )
    return 0;
  const urgent = rules[0][2].test(phrase);
  const secret = rules[1][2].test(phrase);
  const action =
    request.test(phrase) && !/\b(?:we|will|have|was|just) (?:sent|send)\b/i.test(phrase);
  const shorthand =
    urgent &&
    secret &&
    phrase.trim().length <= 24 &&
    !/expires?|valid|generated|received|sent|is\s+\d/i.test(phrase);
  switch (index) {
    case 0:
      return threat.test(match) ||
        (secret && (action || shorthand)) ||
        (rules[3][2].test(phrase) && demand.test(phrase))
        ? 28
        : 0;
    case 1:
      return action ? 65 : shorthand ? 34 : 0;
    case 2:
      return /manager|director|boss|ceo|bank|support|police|new number|बैंक|ব্যাংক/i.test(phrase) &&
        (request.test(nearby) || demand.test(nearby))
        ? 32
        : 0;
    case 3: {
      if (
        /no (?:registration )?fees?|payment (?:received|posted|confirmed)|has been received|paid in full/i.test(
          phrase,
        )
      )
        return 0;
      // A change of payment destination warrants independent confirmation.
      const redirected =
        /\b(?:invoices?|payments?|pay|transfer|wire)\b/i.test(phrase) &&
        /\b(?:use|send|pay|transfer|wire|redirect|switch)\b/i.test(phrase) &&
        /\b(?:new|replacement|updated|different) (?:bank |payment )?(?:details|account|beneficiary)\b/i.test(
          phrase,
        );
      const risky = /gift cards?|vouchers?|crypto|bitcoin|new wallet|refundable deposit/i.test(
        phrase,
      );
      const fee = /fees?|deposit|money|payment|funds|पैसे|फीस|शुल्क|টাকা|ফি/i.test(phrase);
      const bait = recruitment.test(nearby) && fee;
      if (bait && /(?:required|mandatory|must be paid)/i.test(phrase)) return 65;
      if (demand.test(phrase) && (risky || bait)) return 65;
      if (redirected) return 32;
      if (/^invoices?$/i.test(match) || !demand.test(phrase)) return 0;
      return urgent || threat.test(nearby) || rules[2][2].test(nearby) ? 32 : 12;
    }
    case 4:
      return 18;
    default:
      return 0;
  }
}

export function detect(input: Input) {
  const raw = original(input);
  const offset = input.kind === 'Email' ? ('From: ' + input.sender + '\nSubject: ').length : 0;
  const body = raw.slice(offset);
  const hits: {
    index: number;
    weight: number;
    start: number;
    match: string;
    reason?: LinkSignal[1];
  }[] = [];
  function record(index: number, weight: number, start: number, match: string) {
    if (weight) hits.push({ index, weight, start, match });
  }
  // Mask links without shifting UTF-16 positions or scoring words inside URLs.
  const plain = body.replace(new RegExp(rules[5][2], 'gi'), (match, start) => {
    const signal = linkSignal(match.replace(/[.,;!)।]+$/u, ''));
    if (signal)
      hits.push({ index: 5, weight: signal[0], reason: signal[1], start: offset + start, match });
    return ' '.repeat(match.length);
  });
  if (input.kind !== 'URL') {
    for (const part of plain.matchAll(/[^.!?;\n।,]+/gu)) {
      const clause = part[0];

      for (const [index, [, , pattern]] of rules.slice(0, 5).entries()) {
        for (const hit of clause.matchAll(new RegExp(pattern, 'gi'))) {
          const start = part.index + hit.index;
          const nearby = plain.slice(Math.max(0, start - 85), start + 85);

          const pivot = /\b(?:but|however|instead|then)\b|लेकिन|কিন্তু/i;
          const phrase =
            clause
              .slice(Math.max(0, hit.index - 54), hit.index)
              .split(pivot)
              .at(-1)! + clause.slice(hit.index, hit.index + hit[0].length + 54).split(pivot)[0];
          const weight = contextWeight(index, hit[0], phrase, nearby);
          record(index, weight, offset + start, hit[0]);
        }
      }
    }
    for (const link of body.matchAll(new RegExp(rules[5][2], 'gi'))) {
      const before = plain.slice(Math.max(0, link.index - 125), link.index);
      if ((verification.test(before) || threat.test(before)) && !protective.test(before))
        hits.push({
          index: 5,
          weight: linkSignals.prompt[0],
          reason: linkSignals.prompt[1],
          start: offset + link.index,
          match: link[0],
        });
    }
    if (input.kind === 'Email' && input.sender) {
      const host = input.sender.split('@')[1]?.toLowerCase();
      const claim = plain.match(/\b(?:from|on behalf of|official)\s+([a-z0-9-]+\.[a-z]{2,})\b/i);
      if (
        claim &&
        host &&
        host !== claim[1].toLowerCase() &&
        !host.endsWith('.' + claim[1].toLowerCase())
      )
        record(2, 32, offset + claim.index!, claim[0]);
    }
  }
  return hits;
}
export type Status = 'Completed' | 'Partial' | 'Failed' | 'Unavailable';
export function analyse(
  input: Input,
  id: string,
  date: number,
  mode: 'normal' | 'failure' | 'unavailable' = 'normal',
) {
  const raw = original(input);
  const hits = mode === 'normal' ? detect(input) : [];
  // Under a strong URL finding, pressure supports the same lure. Keep its
  // full weight for separate credential and financial demands.
  const strongLinks = hits.filter((h) => h.index === 5 && h.weight >= 60);
  const hasDemand = hits.some((h) => (h.index === 1 || h.index === 3) && h.weight >= 32);
  let total = 0;
  const evidence = rules.flatMap(([label, , , reason], index) => {
    const best = hits.filter((h) => h.index === index).sort((a, b) => b.weight - a.weight)[0];
    if (!best) return [];
    const linkPressure =
      index === 0 &&
      !hasDemand &&
      strongLinks.some((link) => Math.abs(link.start - best.start) <= 125);
    const weight = linkPressure ? Math.round(best.weight / 3) : best.weight;
    const points = Math.min(weight, 100 - total);
    total += points;
    return [
      {
        label,
        points,
        reason: best.reason ?? reason,
        match: best.match,
        start: best.start,
        weight,
      },
    ];
  });
  const status: Status =
    mode === 'failure'
      ? 'Failed'
      : mode === 'unavailable' ||
          !/\p{L}.{2}/u.test(input.text.trim()) ||
          (!evidence.length &&
            !/([a-z]{3}|[\p{Script=Devanagari}\p{Script=Bengali}]{2})/iu.test(input.text))
        ? 'Unavailable'
        : input.kind === 'URL' || /https?:\/\//i.test(raw)
          ? 'Partial'
          : 'Completed';
  const risk = riskFor(status === 'Unavailable' || status === 'Failed' ? null : total);
  return {
    id,
    date,
    input,
    status,
    evidence: risk.score === null ? [] : evidence,
    ...risk,
    bookmarked: false,
  };
}
export type Scan = ReturnType<typeof analyse>;
export function day(time: number) {
  const d = new Date(time);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function daysAgo(time: number, count: number) {
  const d = new Date(time);
  d.setDate(d.getDate() - count);
  return d.getTime();
}
export function fixtures(now: number) {
  const samples: Input[] = [
    {
      kind: 'Email',
      sender: 'team@example.invalid',
      subject: 'Meeting confirmation',
      text: 'See you on Monday.',
    },
    { kind: 'Message', text: 'Send your verification code for your account.' },
    { kind: 'URL', text: 'https://bank-login.example/urgent/password' },
    { kind: 'Screenshot', text: 'Review the new address: https://account.example/login' },
    {
      kind: 'Email',
      sender: 'news@example.invalid',
      subject: 'Monthly newsletter',
      text: 'Read at https://news.example.invalid',
    },
    { kind: 'Message', text: 'Unexpected prize draw today.' },
    { kind: 'URL', text: 'https://example.invalid' },
  ];
  return samples.map((input, i) => ({
    ...analyse(
      input,
      'SS-' + (1048 - i),
      daysAgo(now, [0, 0, 1, 2, 2, 3, 4][i]),
      i === 6 ? 'unavailable' : 'normal',
    ),
    bookmarked: i === 1 || i === 3,
  }));
}
export const defaults = {
  query: '',
  type: 'All types',
  risk: 'All risks',
  from: '',
  to: '',
  sort: 'Newest',
  stars: false,
};
export function filterScans(rows: Scan[], f: typeof defaults) {
  return rows
    .filter(
      (r) =>
        (!f.stars || r.bookmarked) &&
        (f.type === defaults.type || r.input.kind === f.type) &&
        (f.risk === defaults.risk || r.severity === f.risk) &&
        (!f.from || day(r.date) >= f.from) &&
        (!f.to || day(r.date) <= f.to) &&
        (r.id + ' ' + original(r.input)).toLowerCase().includes(f.query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      f.sort === 'Oldest'
        ? a.date - b.date
        : f.sort === 'Highest score'
          ? (b.score ?? -1) - (a.score ?? -1)
          : b.date - a.date,
    );
}
