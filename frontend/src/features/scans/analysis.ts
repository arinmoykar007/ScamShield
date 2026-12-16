import { riskFor } from '../../components/shared/risk/risk';

export const kinds = ['Message', 'Email', 'Screenshot', 'URL'] as const;
export type Kind = (typeof kinds)[number];
export type Input = { kind: Kind; text: string; sender?: string; subject?: string };
export const maxBytes = 5 * 1024 * 1024;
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
export const rules = [
  [
    'Urgent language',
    28,
    /urgent(?:ly)?|immediately|today|act now|suspend\w*|तुरंत|এখনই/i,
    'Time pressure can discourage verification.',
  ],
  [
    'Sensitive information',
    34,
    /password|otp|verification code|passcode|bank details|पिन|পাসওয়ার্ড/i,
    'Never share passwords or one-time codes.',
  ],
  [
    'Identity claim',
    10,
    /account|support|bank|खाता|ব্যাংক/i,
    'A familiar name does not establish identity.',
  ],
  [
    'Payment request',
    32,
    /pay(?:ment)?|transfer|gift card|crypto|भुगतान|টাকা/i,
    'Confirm payment requests through a trusted channel.',
  ],
  ['Prize offer', 18, /prize|winner|lottery|reward/i, 'Unexpected offers may be used as bait.'],
  ['Web address', 12, /https?:\/\//i, 'The destination has not been checked.'],
] as const;
export type Status = 'Completed' | 'Partial' | 'Failed' | 'Unavailable';
export function analyse(
  input: Input,
  id: string,
  date: number,
  mode: 'normal' | 'failure' | 'unavailable' = 'normal',
) {
  const raw = original(input);
  let total = 0;
  const evidence = rules.flatMap(([label, weight, pattern, reason]) => {
    const match = raw.match(pattern);
    if (!match || mode !== 'normal') return [];
    const points = Math.min(weight, 100 - total);
    total += points;
    return [{ label, points, reason, match: match[0] }];
  });
  const status: Status =
    mode === 'failure'
      ? 'Failed'
      : mode === 'unavailable' ||
          !/\p{L}.{2}/u.test(input.text.trim()) ||
          (!evidence.length && !/[a-z]{3}/i.test(input.text))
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
    { kind: 'Message', text: 'Your account will be suspended today. Send your verification code.' },
    { kind: 'URL', text: 'https://payment.example.invalid/urgent/password' },
    { kind: 'Screenshot', text: 'Delivery notification: account payment due.' },
    {
      kind: 'Email',
      sender: 'news@example.invalid',
      subject: 'Monthly newsletter',
      text: 'Read at https://news.example.invalid',
    },
    { kind: 'Message', text: 'Claim your prize today. Pay a fee.' },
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
