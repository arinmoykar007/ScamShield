import type { IconName } from '../components/shared/brand/icons';
export const publicPages = {
  home: ['/', 'Home'],
  features: ['/features', 'Features'],
  process: ['/how-it-works', 'How it works'],
  awareness: ['/scam-awareness', 'Awareness'],
  about: ['/about', 'About'],
  contact: ['/contact', 'Contact'],
  help: ['/faq', 'FAQ & Help'],
  privacy: ['/privacy', 'Privacy & Terms'],
} as const;
export type PublicId = keyof typeof publicPages;
export const authPages = {
  login: ['/login', 'Log in'],
  register: ['/signup', 'Create account'],
  forgot: ['/forgot-password', 'Forgot password'],
  sent: ['/reset-confirmation', 'Check your email'],
  email: ['/reset-email', 'Reset email preview'],
  reset: ['/reset-password', 'Create a new password'],
  success: ['/reset-success', 'Password updated'],
  welcome: ['/welcome', 'Welcome'],
  verify: ['/verify-admin', 'Administrator verification'],
  expired: ['/session-expired', 'Session expired'],
  logout: ['/signed-out', 'Signed out'],
} as const;
export type AuthId = keyof typeof authPages;
export type Role = 'user' | 'admin';
export type Destination = { path: string; label: string; icon: IconName };
export const workspaces: Record<Role, Destination[]> = {
  user: [
    { path: '/dashboard', label: 'Overview', icon: 'LayoutDashboard' },
    { path: '/scan', label: 'New scan', icon: 'ScanLine' },
    { path: '/results', label: 'Analysis results', icon: 'ScanText' },
    { path: '/history', label: 'Scan history', icon: 'History' },
    { path: '/community', label: 'Community reports', icon: 'Users' },
    { path: '/report', label: 'Report a scam', icon: 'Flag' },
    { path: '/learning', label: 'Awareness & learning', icon: 'BookOpen' },
    { path: '/notifications', label: 'Notifications', icon: 'Bell' },
    { path: '/profile', label: 'Profile', icon: 'UserRound' },
    { path: '/settings', label: 'Settings', icon: 'Settings' },
    { path: '/faq', label: 'Help & support', icon: 'CircleHelp' },
  ],
  admin: [
    { path: '/admin', label: 'Overview', icon: 'LayoutDashboard' },
    { path: '/admin/users', label: 'User management', icon: 'Users' },
    { path: '/admin/reports', label: 'Scam reports', icon: 'Flag' },
    { path: '/admin/analysis', label: 'Analysis monitoring', icon: 'Activity' },
    { path: '/admin/rules', label: 'Detection rules', icon: 'ListChecks' },
    { path: '/admin/feedback', label: 'Result feedback', icon: 'MessageSquare' },
    { path: '/admin/learning', label: 'Learning content', icon: 'BookOpen' },
    { path: '/admin/support', label: 'Support tickets', icon: 'CircleHelp' },
    { path: '/admin/analytics', label: 'Analytics', icon: 'ChartNoAxesColumn' },
    { path: '/admin/health', label: 'System health', icon: 'Server' },
    { path: '/admin/audit', label: 'Audit logs', icon: 'ClipboardList' },
    { path: '/admin/roles', label: 'Roles & permissions', icon: 'UserCog' },
    { path: '/admin/settings', label: 'Admin settings', icon: 'Settings' },
    { path: '/admin/profile', label: 'Profile', icon: 'UserRound' },
  ],
};
export const memberPaths = ['/community', '/report', '/learning', '/profile', '/settings'];
export function destination(path: string) {
  return workspaces.user.find(
    (r) => r.path === path || (memberPaths.includes(r.path) && path.startsWith(r.path + '/')),
  );
}
export const scanPaths = ['/dashboard', '/scan', '/results', '/history', '/notifications'];
export const overview = (role: Role) => workspaces[role][0].path;
export const workspaceRoles: Role[] = ['user', 'admin'];
