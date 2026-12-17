import type { Session } from '../../services/demo';
export const titles = [
  'Admin Dashboard Overview',
  'User Management',
  'User Details & Account Management',
  'Scam Report Moderation Queue',
  'Report Review & Moderation Details',
  'Published Community Reports Management',
  'Scan & Analysis Monitoring',
  'Analysis Investigation Details',
  'Scam Detection Rules & Indicators',
  'Add / Edit Detection Rule',
  'Result Feedback & Accuracy Management',
  'Learning Content Management',
  'Create / Edit Learning Content',
  'Quiz & Scam Simulator Management',
  'Support Ticket Management',
  'Support Ticket Details',
  'Platform Analytics & Insights',
  'System Health & Service Monitoring',
  'Admin Activity & Audit Logs',
  'Admin Roles & Permissions',
  'Admin Settings',
  'Admin Error & Interaction States',
];
export const categories = [
  'Phishing & Email',
  'SMS & Messaging',
  'UPI & Payment',
  'Website & URL Safety',
  'Recruitment',
  'Shopping',
  'Investment',
  'Impersonation',
  'Social Media',
  'General Safety',
];
export const permissions = [
  'Moderate reports',
  'Publish lessons',
  'Manage tickets',
  'Investigate scans',
  'Manage users',
  'View analytics',
];
export const staff = [
  'Super Admin',
  'Moderator',
  'Content Editor',
  'Support Agent',
  'Security Analyst',
  'Analytics Viewer',
];
export const settings = {
  maintenance: false,
  alerts: true,
  pause: false,
  timeout: '30 minutes',
  retention: '30 days',
  announcement: '',
};
export type Section =
  'users' | 'reports' | 'analysis' | 'feedback' | 'support' | 'rules' | 'learning';
export type Entry = {
  id: string;
  name: string;
  status: string;
  category: string;
  agent?: string;
  priority?: string;
  consent?: boolean;
  flags?: number;
  helpful?: number;
  scans?: number;
  email?: string;
  duration?: string;
  risk?: string;
  notes?: string;
  reply?: string;
  verified?: boolean;
  fields?: Record<string, string>;
};
export type Log = {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: number;
  reason: string;
};
export function seedAdmin() {
  const records: Record<Section, Entry[]> = {
    users: [
      'Alex Morgan',
      'Sam Wilson',
      'Jamie Lee',
      'Taylor Smith',
      'Jordan Roy',
      'Avery Das',
    ].map((name, i) => ({
      id: 'US-' + (1024 + i),
      name,
      email: name[0].toLowerCase() + i + '@example.invalid',
      status: ['Active', 'Suspended', 'Unverified', 'Active', 'Active', 'Active'][i],
      category: 'Member',
      scans: [128, 42, 0, 67, 18, 35][i],
      verified: i !== 2,
    })),
    reports: [
      'Fake bank KYC',
      'Advance interview fee',
      'Refund request',
      'Suspicious login prompt',
      'Payment impersonation',
      'Recruitment deposit',
    ].map((name, i) => ({
      id: 'SR-' + [1048, 1047, 1046, 1020, 1019, 1018][i],
      name,
      status: i >= 3 ? 'Published' : i === 1 ? 'Under review' : 'Pending',
      category: ['SMS', 'Recruitment', 'Payment', 'Phishing', 'Payment', 'Recruitment'][i],
      agent: i === 1 ? 'Moderator 02' : 'Admin 01',
      consent: i !== 1,
      priority: i === 1 ? 'Medium' : 'High',
      flags: [0, 0, 0, 2, 0, 1][i],
      helpful: [0, 0, 0, 84, 62, 41][i],
    })),
    analysis: ['Email', 'Message', 'URL', 'Screenshot'].map((category, i) => ({
      id: 'SS-' + (1048 - i),
      category,
      name: category,
      status: ['Completed', 'Completed', 'Partial', 'Failed'][i],
      duration: ['1.2 s', '0.8 s', '3.4 s', '2.0 s'][i],
      risk: ['Low · 12', 'Moderate · 41', 'Critical · 91', 'Unknown'][i],
    })),
    feedback: ['Missed indicator', 'Incorrect warning', 'Unclear explanation'].map(
      (category, i) => ({
        id: 'FB-' + (1048 - i),
        category,
        name: 'SS-' + (1046 + i),
        status: ['Pending', 'Review', 'Resolved'][i],
      }),
    ),
    support: ['Unable to scan', 'Account issue', 'Export issue'].map((name, i) => ({
      id: 'TK-' + (1048 - i),
      name,
      category: 'Support',
      status: ['Open', 'In progress', 'Resolved'][i],
      priority: ['High', 'Medium', 'Low'][i],
      agent: i === 1 ? 'Support 02' : 'Support 01',
    })),
    rules: ['Urgency', 'Credential request', 'URL patterns', 'Experimental'].map((name, i) => ({
      id: 'RL-' + (101 + i),
      name,
      category: ['Message / Email', 'All scanners', 'URL', 'Email'][i],
      status: i === 3 ? 'Draft' : 'Active',
      fields: {
        Weight: ['25', '30', '20', '10'][i],
        Condition: ['act now', 'password', 'example.invalid', 'limited time'][i],
        Category: 'Social engineering',
        Explanation: 'Unexpected demands can create pressure.',
        Recommendation: 'Verify independently.',
      },
    })),
    learning: [
      ...categories.map((category, i) => ({
        id: 'LS-' + (101 + i),
        category,
        name: i ? 'Recognizing ' + category : 'How to identify phishing emails',
        status: 'Published',
        fields: {
          Type: 'Lesson',
          Difficulty: 'Beginner',
          Language: 'English',
          Minutes: '5',
          Objectives: 'Recognize suspicious requests',
          Content: 'An unexpected message asks for immediate action.',
          Recommendation: 'Verify through official channels.',
        },
      })),
      {
        id: 'QZ-101',
        category: categories[0],
        status: 'Published',
        name: 'Phishing basics',
        fields: {
          Type: 'Quiz',
          Difficulty: 'Beginner',
          Question: 'What should you do first?',
          Answers: 'Verify independently\nReply immediately',
          Correct: '1',
          Feedback: 'Use a trusted channel.',
        },
      },
      {
        id: 'SC-101',
        category: categories[1],
        status: 'Draft',
        name: 'Fake bank SMS',
        fields: {
          Type: 'Scenario',
          Input: 'Your account requires immediate verification',
          Classification: 'Suspicious',
          Indicators: 'Urgency',
          Feedback: 'Verify independently.',
        },
      },
    ],
  };
  return {
    records,
    settings,
    roles: staff.map((_, i) => permissions.filter((_, j) => !i || j === (i === 5 ? 5 : i - 1))),
    logs: [
      {
        id: 'A-1',
        actor: 'Moderator 02',
        target: 'SR-1047',
        action: 'Review started',
        time: Date.parse('2026-12-14T09:45:00+05:30'),
        reason: 'Routine sample review',
      },
    ] as Log[],
  };
}
export type Admin = ReturnType<typeof seedAdmin>;
export type Change = (
  | { section: Section; entry: Entry }
  | { section: 'roles'; index: number; grants: string[] }
  | { section: 'settings'; policy: typeof settings }
) & { action: string; reason: string; reviewed?: boolean };
export function applyAction(data: Admin, session: Session, change: Change, now: number): Admin {
  if (
    session.stage !== 'active' ||
    session.role !== 'admin' ||
    session.until <= now ||
    !change.reason.trim()
  )
    return data;
  const next = { ...data };
  let target: string;
  if (change.section === 'roles') {
    if (
      !staff[change.index] ||
      change.index === 0 ||
      change.grants.some((g) => !permissions.includes(g))
    )
      return data;
    next.roles = data.roles.map((p, i) => (i === change.index ? change.grants : p));
    target = staff[change.index];
  } else if (change.section === 'settings') {
    next.settings = change.policy;
    target = 'Platform';
  } else {
    const { section, entry } = change;
    const rows = data.records[section],
      old = rows.find((r) => r.id === entry.id);
    if (!old && section !== 'rules' && section !== 'learning') return data;
    if (
      section === 'reports' &&
      entry.status === 'Published' &&
      (!old?.consent || !change.reviewed)
    )
      return data;
    next.records = {
      ...data.records,
      [section]: old ? rows.map((r) => (r.id === entry.id ? entry : r)) : [entry, ...rows],
    };
    target = entry.id;
  }
  next.logs = [
    {
      id: 'A-' + (data.logs.length + 1),
      action: change.action,
      target,
      reason: change.reason.trim(),
      actor: 'Admin 01',
      time: now,
    },
    ...data.logs,
  ];
  return next;
}
