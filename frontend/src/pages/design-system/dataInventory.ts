import type { Scan, Report, Rule } from '../../components/ui/tables/recordColumns';
import type { Point, RangeDays, Segment } from '../../components/ui/charts/data';

// Source nodes on 00.10, including the four shared data states.
export const dataGroups = [
  { family: 'Table/Header', variants: [{ id: '43:17974', state: 'Default' }] },
  {
    family: 'Table/Row',
    variants: [
      { id: '43:17987', state: 'Default' },
      { id: '43:18000', state: 'Hover' },
      { id: '43:18013', state: 'Selected' },
      { id: '43:18026', state: 'Focus' },
      { id: '43:18039', state: 'Disabled' },
    ],
  },
  { family: 'Table/Toolbar', variants: [{ id: '43:18056', state: 'Default' }] },
  { family: 'Table/Pagination', variants: [{ id: '43:18089', state: 'Default' }] },
  {
    family: 'Table/Sort',
    variants: [
      { id: '49:18088', state: 'Unsorted' },
      { id: '49:18090', state: 'Ascending' },
      { id: '49:18092', state: 'Descending' },
    ],
  },
  {
    family: 'Table/PageControl',
    variants: [
      { id: '49:18095', state: 'Default' },
      { id: '49:18097', state: 'Hover' },
      { id: '49:18099', state: 'Selected' },
      { id: '49:18101', state: 'Focus' },
      { id: '49:18103', state: 'Disabled' },
    ],
  },
  { family: 'Table/ScanHistory', variants: [{ id: '43:18096', state: 'Default' }] },
  { family: 'Table/Reports', variants: [{ id: '43:18181', state: 'Default' }] },
  { family: 'Table/Rules', variants: [{ id: '43:18221', state: 'Default' }] },
  { family: 'Chart/Line', variants: [{ id: '43:18264', state: 'Default' }] },
  { family: 'Chart/Area', variants: [{ id: '43:18292', state: 'Default' }] },
  { family: 'Chart/Bar', variants: [{ id: '43:18322', state: 'Default' }] },
  { family: 'Chart/Distribution', variants: [{ id: '43:18351', state: 'Default' }] },
  { family: 'Chart/Legend', variants: [{ id: '43:18379', state: 'Default' }] },
  { family: 'Chart/Tooltip', variants: [{ id: '43:18386', state: 'Default' }] },
  {
    family: 'Data/State',
    variants: [
      { id: '43:18389', state: 'Loading' },
      { id: '43:18394', state: 'Empty' },
      { id: '43:18397', state: 'NoResults' },
      { id: '43:18400', state: 'Error' },
    ],
  },
  {
    family: 'Chart/Range',
    variants: [
      { id: '49:18106', state: '7 days' },
      { id: '49:18108', state: '30 days' },
      { id: '49:18110', state: '90 days' },
    ],
  },
] as const;

const types = ['Message', 'URL', 'Screenshot'] as const;
const categories = ['Delivery', 'Banking', 'Impersonation', 'Online shopping'];
const first: [Scan['type'], number, number | null][] = [
  ['Message', 18, 12],
  ['URL', 17, 72],
  ['Screenshot', 17, 45],
  ['URL', 16, null],
  ['Message', 15, 86],
];
// Preserve the five source records. Additional local examples exercise all 26 pages.
export const scans: Scan[] = Array.from({ length: 128 }, (_, i) => {
  const [type, day, score] = first[i] ?? [
    types[i % 3],
    14 - Math.floor((i - 5) / 2),
    (i * 13) % 101,
  ];
  const category = categories[i % categories.length];
  return {
    id: 'SS-' + (1042 - i),
    date: new Date(Date.UTC(2026, 3, day)).toISOString().slice(0, 10),
    type,
    category,
    description: category + ' ' + type + ' sample',
    score,
    status: score === null ? 'Failed' : 'Completed',
    tone: score === null ? 'Danger' : 'Success',
    action: score === null ? 'Retry' : 'View details',
  };
});
export const reports: Report[] = [
  {
    id: 'RP-201',
    category: 'Delivery',
    date: '2026-04-18',
    priority: 'Review',
    status: 'Pending',
    tone: 'Warning',
    action: 'Review',
  },
  {
    id: 'RP-200',
    category: 'Banking',
    date: '2026-04-17',
    priority: 'Review',
    status: 'Published',
    tone: 'Success',
    action: 'View',
  },
];
export const rules: Rule[] = [
  {
    id: 'RL-01',
    indicator: 'OTP request',
    date: '2026-04-18',
    weight: 20,
    status: 'Enabled',
    tone: 'Success',
    action: 'Edit',
  },
  {
    id: 'RL-02',
    indicator: 'Urgency',
    date: '2026-04-17',
    weight: 15,
    status: 'Disabled',
    tone: 'Neutral',
    action: 'Edit',
  },
];

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const week = [24, 40, 32, 58, 46, 70, 62];
const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export function activity(days: RangeDays): Point[] {
  return Array.from({ length: days }, (_, index) => {
    const offset = days - 1 - index;
    return {
      label: days === 7 ? weekdays[index] : dates.format(Date.UTC(2026, 3, 19 - offset)),
      value: offset < 7 ? week[6 - offset] : 12 + ((offset * 23 + (offset % 5) * 7) % 65),
    };
  });
}
// The distribution and daily counts are independent illustrative specimens.
const breakdown = { 7: [64, 40, 24], 30: [281, 164, 97], 90: [842, 490, 313] };
const colors = ['blue', 'cyan', 'purple'];
export function segments(days: RangeDays): Segment[] {
  return types.map((label, i) => ({
    label,
    value: breakdown[days][i],
    fill: 'var(--ss-color-chart-' + colors[i] + ')',
  }));
}
