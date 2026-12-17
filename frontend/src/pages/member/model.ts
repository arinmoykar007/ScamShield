import { demos } from '../../services/demo';
export const categories = [
  'SMS / messaging',
  'Email / phishing',
  'Fake website / URL',
  'Phone call',
  'UPI / payment',
  'Job / recruitment',
  'Shopping',
  'Investment',
  'Social impersonation',
  'Other suspicious activity',
];
export const platforms = [
  'SMS',
  'Email',
  'Website',
  'Phone',
  'Messaging app',
  'UPI',
  'Social media',
  'Other',
];
export const channels = [
  'Scan result notifications',
  'High-risk scam alerts',
  'Community report updates',
  'Trending scam alerts',
  'Learning reminders',
  'Weekly safety summary',
  'Product updates',
  'Essential account security alerts',
];
export const defaults = {
  history: false,
  retain: false,
  mask: true,
  recommend: true,
  analytics: false,
  retention: 'Session only',
  web: channels.map((_, i) => i !== 6),
  email: channels.map((_, i) => i === 1 || i === 7),
  digest: 'Weekly',
  quiet: '22:00 – 07:00',
  zone: 'Asia/Kolkata',
  country: 'India',
  format: 'DD/MM/YYYY',
  explanation: 'Website language',
  compact: false,
  focus: false,
  motion: false,
  contrast: false,
  size: 'Default',
  scanner: 'Show selection',
  detail: 'Overview',
  language: 'Use language preference',
  formatExport: 'CSV',
  actions: false,
  regional: false,
};
export const blank = {
  category: '',
  title: '',
  description: '',
  date: '',
  platform: 'SMS',
  content: '',
  url: '',
  loss: '',
  file: undefined as File | undefined,
  editId: '',
  publish: false,
};
export type Draft = typeof blank;
export type Report = Draft & { id: string; status: string };
export type Ticket = {
  id: string;
  subject: string;
  status: string;
  date: string;
  category?: string;
  description?: string;
  scan?: string;
  file?: File;
};
export type Activity = { id: string; date: number; minutes: number; score?: number };
type Profile = {
  first: string;
  last: string;
  name: string;
  email: string;
  phone: string;
  photo?: File;
};
export function memberState(seed: boolean) {
  const reports: Report[] = seed
    ? ['Fake bank KYC', 'Job offer', 'Payment request', 'Delivery message'].map((title, i) => ({
        ...blank,
        title,
        id: 'SR-' + (1048 - i),
        status: ['Under review', 'Published', 'Changes required', 'Under review'][i],
        description: [
          'An unfamiliar link asked for bank verification.',
          'A recruiter requested an advance fee.',
          'An unexpected payment request arrived.',
          'A parcel notice requested payment.',
        ][i],
        category: categories[[0, 5, 4, 0][i]],
        date: '2026-12-14',
      }))
    : [];
  const tickets: Ticket[] = seed
    ? [
        { id: 'SUP-104', subject: 'Scanner issue', status: 'Under review', date: '14 Dec' },
        { id: 'SUP-098', subject: 'Profile update', status: 'Resolved', date: '10 Dec' },
      ]
    : [];
  const activity: Activity[] = seed
    ? ['0-0', '0-1', '1-0', '1-1', '2-0', '2-1', '3-0', '3-1', 'q0', 'q1', 'q2', 'q3', 'q4'].map(
        (id, i) => ({
          id,
          date: Date.now() - (6 - Math.floor(i / 2)) * 86400000,
          minutes: [5, 10, 10, 15, 5, 5, 15, 15, 10, 10, 15, 20, 20][i],
          score: i >= 8 ? [80, 90, 70, 80, 90][i - 8] : undefined,
        }),
      )
    : [];
  return {
    reports,
    tickets,
    draft: blank,
    nextReport: 1049,
    selectedReport: '',
    reactions: [] as string[],
    flags: {} as Record<string, string>,
    activity,
    saved: seed ? ['0-2', '3-0', '2-0'] : ([] as string[]),
    recent: seed ? ['0-2'] : ([] as string[]),
    preferences: defaults,
    profile: {
      first: seed ? 'Alex' : '',
      last: seed ? 'Morgan' : '',
      name: seed ? 'Alex Morgan' : 'My account',
      email: demos.user,
      phone: '',
      photo: undefined as File | undefined,
    },
    pendingEmail: '',
    setup: !seed,
    two: false,
    passwordDemo: false,
    devices: ['iPhone · Safari', 'Windows · Edge'],
    locked: '',
    profileDraft: undefined as (Profile & { country: string }) | undefined,
  };
}
export type Member = ReturnType<typeof memberState>;
export function sensitive(text: string) {
  return /(?:password|otp|passcode|pin|one.time code|cvv)\b\s*(?:is\s+|[:=]\s*)?[\w@!#$%]{3,}|\b\d{4,8}\b|(?:\d[\s-]*){10,}|[\w.-]+@[\w.-]+\.\w+/i.test(
    text,
  );
}
export function dateLabel(date: Date, format: string, zone: string) {
  const options = { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' } as const;
  return new Intl.DateTimeFormat(
    format === 'MM/DD/YYYY' ? 'en-US' : format === 'YYYY-MM-DD' ? 'sv-SE' : 'en-GB',
    options,
  ).format(date);
}
