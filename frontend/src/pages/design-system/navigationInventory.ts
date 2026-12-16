import type { Group } from '../../components/ui/navigation/Sidebar';
import type { Notice } from '../../components/ui/navigation/Notifications';
// Figma 17:6583. The final four nodes are preview compositions only.
export const navigationGroups = [
  {
    family: 'SidebarItem',
    variants: [
      { node: '32:5299', mode: 'Expanded', state: 'Default' },
      { node: '32:5314', mode: 'Expanded', state: 'Hover' },
      { node: '32:5329', mode: 'Expanded', state: 'Active' },
      { node: '32:5344', mode: 'Expanded', state: 'Focus' },
      { node: '32:5359', mode: 'Expanded', state: 'Pressed' },
      { node: '32:5374', mode: 'Expanded', state: 'Disabled' },
      { node: '32:5389', mode: 'Collapsed', state: 'Default' },
      { node: '32:5404', mode: 'Collapsed', state: 'Hover' },
      { node: '32:5419', mode: 'Collapsed', state: 'Active' },
      { node: '32:5434', mode: 'Collapsed', state: 'Focus' },
      { node: '32:5449', mode: 'Collapsed', state: 'Pressed' },
      { node: '32:5464', mode: 'Collapsed', state: 'Disabled' },
    ],
  },
  {
    family: 'SidebarToggle',
    variants: [
      { node: '32:5480', mode: 'Expanded', state: 'Default' },
      { node: '32:5496', mode: 'Expanded', state: 'Hover' },
      { node: '32:5512', mode: 'Expanded', state: 'Focus' },
      { node: '32:5528', mode: 'Expanded', state: 'Pressed' },
      { node: '32:5544', mode: 'Collapsed', state: 'Default' },
      { node: '32:5558', mode: 'Collapsed', state: 'Hover' },
      { node: '32:5572', mode: 'Collapsed', state: 'Focus' },
      { node: '32:5586', mode: 'Collapsed', state: 'Pressed' },
    ],
  },
  {
    family: 'SidebarHeader',
    variants: [
      { node: '32:5601', mode: 'Expanded' },
      { node: '32:5610', mode: 'Collapsed' },
    ],
  },
  {
    family: 'SidebarGroup',
    variants: [
      { node: '32:7014', mode: 'Expanded', items: 3 },
      { node: '32:7079', mode: 'Expanded', items: 2 },
      { node: '32:7118', mode: 'Expanded', items: 5 },
      { node: '32:7224', mode: 'Collapsed', items: 3 },
      { node: '32:7291', mode: 'Collapsed', items: 2 },
      { node: '32:7330', mode: 'Collapsed', items: 5 },
    ],
  },
  {
    family: 'SidebarFooter',
    variants: [
      { node: '32:7437', mode: 'Expanded' },
      { node: '32:7481', mode: 'Collapsed' },
    ],
  },
  {
    family: 'UserSidebar',
    variants: [
      { node: '32:7524', mode: 'Expanded' },
      { node: '32:7695', mode: 'Collapsed' },
    ],
  },
  {
    family: 'AdminSidebar',
    variants: [
      { node: '32:7864', mode: 'Expanded' },
      { node: '32:8069', mode: 'Collapsed' },
    ],
  },
  {
    family: 'Tooltip',
    variants: [
      { node: '32:10291', placement: 'Right' },
      { node: '32:10296', placement: 'Left' },
      { node: '32:10301', placement: 'Top' },
      { node: '32:10306', placement: 'Bottom' },
    ],
  },
  {
    family: 'BreadcrumbItem',
    variants: [
      { node: '32:5832', state: 'Default' },
      { node: '32:5844', state: 'Hover' },
      { node: '32:5856', state: 'Focus' },
      { node: '32:5868', state: 'Current' },
      { node: '32:5880', state: 'Disabled' },
    ],
  },
  {
    family: 'Breadcrumb',
    variants: [
      { node: '32:5893', depth: 'One' },
      { node: '32:5913', depth: 'Two' },
      { node: '32:5945', depth: 'Three' },
      { node: '32:5982', depth: 'Four' },
      { node: '32:6031', depth: 'Overflow' },
    ],
  },
  {
    family: 'Avatar',
    variants: [
      { node: '32:6093', size: 24, content: 'Initials' },
      { node: '32:6106', size: 24, content: 'Profile image' },
      { node: '32:6119', size: 24, content: 'Generic icon' },
      { node: '32:6132', size: 32, content: 'Initials' },
      { node: '32:6145', size: 32, content: 'Profile image' },
      { node: '32:6158', size: 32, content: 'Generic icon' },
      { node: '32:6171', size: 36, content: 'Initials' },
      { node: '32:6184', size: 36, content: 'Profile image' },
      { node: '32:6197', size: 36, content: 'Generic icon' },
      { node: '32:6210', size: 40, content: 'Initials' },
      { node: '32:6223', size: 40, content: 'Profile image' },
      { node: '32:6236', size: 40, content: 'Generic icon' },
      { node: '32:6249', size: 48, content: 'Initials' },
      { node: '32:6262', size: 48, content: 'Profile image' },
      { node: '32:6275', size: 48, content: 'Generic icon' },
    ],
  },
  {
    family: 'AccountTrigger',
    variants: [
      { node: '32:6289', mode: 'Full', state: 'Default' },
      { node: '32:6301', mode: 'Full', state: 'Hover' },
      { node: '32:6313', mode: 'Full', state: 'Focus' },
      { node: '32:6325', mode: 'Full', state: 'Open' },
      { node: '32:6337', mode: 'Compact', state: 'Default' },
      { node: '32:6349', mode: 'Compact', state: 'Hover' },
      { node: '32:6361', mode: 'Compact', state: 'Focus' },
      { node: '32:6373', mode: 'Compact', state: 'Open' },
    ],
  },
  {
    family: 'MenuItem',
    variants: [
      { node: '32:6386', state: 'Default' },
      { node: '32:6400', state: 'Hover' },
      { node: '32:6414', state: 'Focus' },
      { node: '32:6428', state: 'Pressed' },
      { node: '32:6442', state: 'Selected' },
      { node: '32:6456', state: 'Disabled' },
      { node: '32:6470', state: 'Destructive' },
    ],
  },
  { family: 'AccountMenu', variants: [{ node: '32:6485', state: 'Default' }] },
  {
    family: 'NotificationTrigger',
    variants: [
      { node: '32:6615', state: 'Default' },
      { node: '32:6633', state: 'Hover' },
      { node: '32:6651', state: 'Focus' },
      { node: '32:6669', state: 'Open' },
    ],
  },
  {
    family: 'NotificationItem',
    variants: [
      { node: '32:6688', status: 'Read', state: 'Default' },
      { node: '32:6702', status: 'Read', state: 'Hover' },
      { node: '32:6716', status: 'Read', state: 'Focus' },
      { node: '32:6730', status: 'Unread', state: 'Default' },
      { node: '32:6744', status: 'Unread', state: 'Hover' },
      { node: '32:6758', status: 'Unread', state: 'Focus' },
    ],
  },
  {
    family: 'NotificationMenu',
    variants: [
      { node: '32:6773', state: 'Unread' },
      { node: '32:6877', state: 'All read' },
      { node: '32:6981', state: 'Empty' },
    ],
  },
  {
    family: 'PublicLink',
    variants: [
      { node: '32:5619', state: 'Default' },
      { node: '32:5621', state: 'Hover' },
      { node: '32:5623', state: 'Active' },
      { node: '32:5626', state: 'Focus' },
    ],
  },
  {
    family: 'PublicHeader',
    variants: [
      { node: '32:5630', session: 'Signed out' },
      { node: '32:5709', session: 'Signed in' },
    ],
  },
  {
    family: 'Topbar',
    variants: [
      { node: '32:9244', panel: 'Default' },
      { node: '32:9306', panel: 'Notifications open' },
      { node: '32:9436', panel: 'Account open' },
      { node: '32:9541', panel: 'Language open' },
    ],
  },
  {
    family: 'AppShell',
    variants: [
      { node: '32:12494', workspace: 'User', mode: 'Expanded' },
      { node: '32:12688', workspace: 'User', mode: 'Collapsed' },
      { node: '32:12879', workspace: 'Admin', mode: 'Expanded' },
      { node: '32:13080', workspace: 'Admin', mode: 'Collapsed' },
    ],
  },
] as const;
type Family = (typeof navigationGroups)[number];
export type Example = {
  [G in Family as G['family']]: { family: G['family'] } & G['variants'][number];
}[Family['family']];
export const examples = navigationGroups.flatMap((group) =>
  group.variants.map((variant) => ({ family: group.family, ...variant }) as Example),
);
export const user = { name: 'Taylor Morgan', email: 'taylor@example.org' };
export const notices: Notice[] = [
  {
    id: '0',
    icon: 'Flag',
    iconSize: 24,
    title: 'Report received',
    description: 'We received your report about a suspicious delivery message.',
    time: '5 min ago',
    unread: true,
  },
  {
    id: '1',
    icon: 'ClipboardList',
    title: 'Report status updated',
    description:
      'The moderation team reviewed your report and recorded the outcome in Scan History.',
    time: '38 min ago',
    unread: true,
  },
  {
    id: '2',
    icon: 'CircleCheck',
    title: 'Account preferences saved',
    description: 'Your language and notification preferences were saved.',
    time: 'Yesterday',
    unread: false,
  },
  {
    id: '3',
    icon: 'ShieldCheck',
    title: 'Security settings updated',
    description:
      'Your account security settings were updated. If this wasn’t you, review your account.',
    time: 'Yesterday',
    unread: false,
  },
];
export const workspace: Group = {
  heading: 'WORKSPACE',
  items: [
    { label: 'Dashboard', icon: 'LayoutDashboard', iconSize: 24 },
    { label: 'Scam Analysis', icon: 'ScanLine' },
    { label: 'Scan History', icon: 'History' },
  ],
};
export const community: Group = {
  heading: 'COMMUNITY & LEARNING',
  items: [
    { label: 'Report a Scam', icon: 'Flag' },
    { label: 'Community', icon: 'Users' },
    { label: 'Learning Centre', icon: 'BookOpen' },
  ],
};
export const account: Group = {
  heading: 'ACCOUNT',
  items: [
    { label: 'Profile', icon: 'UserRound' },
    { label: 'Settings', icon: 'Settings' },
  ],
};
export const administration: Group = {
  heading: 'ADMINISTRATION',
  items: [
    { label: 'Admin Overview', icon: 'LayoutDashboard', iconSize: 24 },
    { label: 'Report Moderation', icon: 'Flag', count: 12 },
    { label: 'Detection Rules', icon: 'ListChecks' },
    { label: 'User Management', icon: 'UserCog' },
    { label: 'User Feedback', icon: 'MessageSquare' },
  ],
};
export const system: Group = {
  heading: 'SYSTEM',
  items: [
    { label: 'System Status', icon: 'Activity' },
    { label: 'Audit Logs', icon: 'ClipboardList' },
    { label: 'Settings', icon: 'Settings' },
  ],
};
export const publicLinks = ['Home', 'How It Works', 'About', 'FAQ', 'Contact'];
