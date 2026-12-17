const indicators: Record<string, string> = {
  Phishing: 'Unfamiliar sender · Unexpected request for sensitive information',
  Payment: 'Unsolicited payment instructions · Unexpected request for approval or access',
  Recruitment: 'Advance fees · Unverified recruiter',
  Delivery: 'Unknown order or redelivery charge',
  Shopping: 'Unverified store · Check the address and payment terms',
  Impersonation: 'Changed contact details · Urgent transfer request',
  Investment: 'Pressure to invest · Unrealistic promises',
};
export const feed = [
  [
    'Fake bank KYC verification',
    'Phishing',
    'SMS',
    'Requests banking details through an unfamiliar link.',
  ],
  [
    'Fake work-from-home job offer',
    'Recruitment',
    'Email',
    'Requests an advance registration fee.',
  ],
  ['Suspicious delivery notification', 'Delivery', 'SMS', 'Requests a small redelivery payment.'],
  ['Fake account suspension warning', 'Phishing', 'Email', 'Threatens immediate account closure.'],
  ['Collect request', 'Payment', 'UPI', 'A stranger requests approval to issue a refund.'],
  ['Discount electronics', 'Shopping', 'Website', 'Only advance transfers accepted.'],
  [
    'Cloned contact',
    'Impersonation',
    'Messaging app',
    'An unfamiliar account requests emergency funds.',
  ],
  ['False refund', 'Payment', 'Phone', 'An unsolicited caller asks for a remote session.'],
  ['Interview deposit', 'Recruitment', 'Messaging app', 'A deposit is requested before interview.'],
  ['Unexpected tax update', 'Phishing', 'Email', 'A document requests private credentials.'],
  ['Contest prize', 'Payment', 'SMS', 'A prize requires a release fee.'],
  ['Advance parcel fee', 'Delivery', 'Email', 'An invoice refers to an unknown order.'],
  ['Fake storefront', 'Shopping', 'Website', 'The address imitates an established store.'],
  ['Guaranteed return', 'Investment', 'Social media', 'A post promises instant profits.'],
  ['Urgent help', 'Impersonation', 'Social media', 'A copied account requests a transfer.'],
  ['Training fee', 'Recruitment', 'Phone', 'An unsolicited caller requests payment.'],
  ['Unfamiliar sign-in', 'Phishing', 'SMS', 'A message requests a one-time code.'],
  [
    'Trading network',
    'Investment',
    'Messaging app',
    'A group pressures members to invest immediately.',
  ],
].map(([title, category, platform, description], i) => ({
  id: String(i + 1),
  title,
  category,
  platform,
  description,
  indicators: indicators[category],
  age: i,
  helpful: (38 + 13 * i) % 51,
  seen: (24 + 5 * i) % 34,
}));
export const initial = {
  search: '',
  category: 'All categories',
  platform: 'All platforms',
  range: 'Last 30 days',
  sort: 'Latest',
};
export const types = [initial.category, ...new Set(feed.map((r) => r.category))];
export const ranges = ['Last 7 days', 'Last 30 days'];
export function filter(f: typeof initial, reactions: string[] = []) {
  const count = (id: string) => Number(reactions.includes(id));
  return feed
    .filter(
      (r) =>
        r.age < (f.range === ranges[0] ? 7 : 30) &&
        (f.category === initial.category || r.category === f.category) &&
        (f.platform === initial.platform || r.platform === f.platform) &&
        f.search
          .toLowerCase()
          .trim()
          .split(/\s+/)
          .every((word) =>
            (r.title + ' ' + r.description + ' ' + r.category).toLowerCase().includes(word),
          ),
    )
    .map((r) => ({
      ...r,
      helpful: r.helpful + count(r.id + 'Helpful'),
      seen: r.seen + count(r.id + 'Encountered this too'),
    }))
    .sort((a, b) =>
      f.sort === 'Most helpful'
        ? b.helpful - a.helpful
        : f.sort === 'Most encountered'
          ? b.seen - a.seen
          : f.sort === 'Trending'
            ? b.seen + b.helpful - a.seen - a.helpful
            : a.age - b.age,
    );
}
