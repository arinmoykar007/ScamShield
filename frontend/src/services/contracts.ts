// Proposed application-facing contracts only. No URLs, providers or transport are bound here.
import type { Session } from './demo';
import type { Notice } from '../components/ui/navigation/Notifications';
import type { Input, Scan, defaults as historyFilters } from '../features/scans/analysis';
import type { Activity, Member, Report, Ticket } from '../pages/member/model';
import type { feed, initial as feedFilters } from '../pages/community/feed';
import type { modules, summarize } from '../pages/learning/content';
import type { Admin, Entry, Log, Section } from '../pages/admin/model';

export type Language = 'en' | 'hi' | 'bn';
type PageQuery = { page: number; pageSize: number };
type Page<T> = PageQuery & { items: T[]; total: number };
type Operation<Request, Response = void> = (
  request: Request,
  signal?: AbortSignal,
) => Promise<Response>;

// No role on public registration. Only a verified server session may supply a role.
export interface IdentityService {
  register: Operation<
    { email: string; password: string; name: string; acceptedTerms: true },
    Session
  >;
  login: Operation<{ email: string; password: string; remember: boolean }, Session>;
  logout: Operation<void>;
  current: Operation<void, Session>;
  extend: Operation<void, Session>;
  verifyEmail: Operation<{ code: string }>;
  requestReset: Operation<{ email: string }>;
  reset: Operation<{ proof: string; password: string }>;
  verifySecondFactor: Operation<{ code: string }, Extract<Session, { stage: 'active' }>>;
  sessions: Operation<void, { id: string; device: string; current: boolean; lastActive: number }[]>;
  revoke: Operation<{ sessionId: string }>;
}

type ScanSummary = Pick<Scan, 'id' | 'date' | 'status' | 'severity' | 'score' | 'bookmarked'> & {
  kind: Input['kind'];
};
type RiskCounts = Record<Scan['severity'], number>;
type DailyCount = { date: string; count: number };
export interface DashboardService {
  overview: Operation<
    void,
    { total: number; risks: RiskCounts; activity: DailyCount[]; recent: ScanSummary[] }
  >;
  notifications: Operation<PageQuery, Page<Omit<Notice, 'icon' | 'iconSize'>>>;
  mark: Operation<{ ids: readonly string[] | 'all'; unread: boolean }>;
}

// Input.text holds the reviewed transcript for Screenshot and literal, untrusted text for URL.
export type ScanRequest = Pick<Input, 'text'> &
  (
    | { kind: 'Email'; sender: string; subject: string }
    | { kind: 'Message' | 'URL'; sender?: never; subject?: never }
    | { kind: 'Screenshot'; attachmentId?: string; reviewed: true }
  );
export type Attachment = { id: string; mediaType: string; bytes: number };
export type AnalysisResult = Omit<Scan, 'input' | 'evidence'> & {
  evidence: Omit<Scan['evidence'][number], 'start' | 'weight'>[];
  language: Language;
  explanation: string;
  recommendations: string[];
  // Half-open UTF-16 offsets into the exact reviewed source, never HTML.
  highlights: { start: number; end: number; evidenceIndex: number }[];
};
export interface AnalysisService {
  uploadScreenshot: Operation<{ file: File; consent: true }, Attachment>;
  extract: Operation<
    { attachmentId: string },
    { status: 'complete' | 'partial'; text: string } | { status: 'unavailable' | 'failed' }
  >;
  analyse: Operation<{ input: ScanRequest; language: Language }, AnalysisResult>;
  explain: Operation<
    { id: string; language: Language },
    Pick<AnalysisResult, 'explanation' | 'recommendations' | 'language'>
  >;
  plan: Operation<{ id: string }, string[]>;
  savePlan: Operation<{ id: string; steps: string[] }>;
  feedback: Operation<{ id: string; choice: string; note?: string }>;
}

type ExportScope = { ids: readonly string[] } | { filters: typeof historyFilters };
export interface HistoryService {
  list: Operation<PageQuery & { filters: typeof historyFilters }, Page<ScanSummary>>;
  save: Operation<{ id: string }, ScanSummary>;
  detail: Operation<{ id: string }, Scan>;
  bookmark: Operation<{ ids: string[]; bookmarked: boolean }>;
  compare: Operation<{ ids: readonly [string, string] }, [Scan, Scan]>;
  remove: Operation<{ ids: readonly [string, ...string[]] } | { all: true }>;
  export: Operation<
    ExportScope & { details: boolean } & (
        { includeOriginal: false } | { includeOriginal: true; confirmed: true }
      ),
    string[][]
  >;
}

// Browser File and draft UI state never appear in the private report payload.
type PrivateReport = Omit<Report, 'file' | 'editId'> & { evidence?: Attachment };
type PublicReport = (typeof feed)[number];
export interface CommunityService {
  uploadEvidence: Operation<{ file: File; consent: true }, Attachment>;
  submit: Operation<
    Omit<PrivateReport, 'status' | 'id' | 'evidence'> & {
      evidenceId?: string;
      processingConsent: true;
      revisionOf?: string;
    },
    PrivateReport
  >;
  mine: Operation<PageQuery, Page<PrivateReport>>;
  track: Operation<{ id: string }, PrivateReport>;
  feed: Operation<PageQuery & { filters: typeof feedFilters }, Page<PublicReport>>;
  react: Operation<{ id: string; kind: 'helpful' | 'seen'; selected: boolean }>;
  flag: Operation<{ id: string; reason: string }>;
  insights: Operation<
    { rangeDays: 7 | 30 },
    { activity: DailyCount[]; categories: Record<string, number> }
  >;
}

type Assessment = { id: string; prompt: string; choices: string[]; indicators?: string[] };
type AssessmentResult = {
  score: number;
  feedback: { id: string; correct: boolean; explanation: string }[];
};
export interface LearningService {
  modules: Operation<void, typeof modules>;
  lesson: Operation<{ id: string }, (typeof modules)[number]['lessons'][number]>;
  bookmarks: Operation<void, Member['saved']>;
  bookmark: Operation<{ id: string; saved: boolean }>;
  progress: Operation<
    void,
    { activity: Activity[]; achievements: ReturnType<typeof summarize>['awards'] }
  >;
  completeLesson: Operation<{ id: string; minutes: number }, Activity>;
  questions: Operation<{ moduleId: string }, Assessment[]>;
  submitQuiz: Operation<
    { moduleId: string; answers: { id: string; choice: number }[] },
    AssessmentResult
  >;
  scenarios: Operation<void, Assessment[]>;
  submitSimulation: Operation<
    { decisions: { id: string; choice: number; indicators: number[] }[] },
    AssessmentResult
  >;
}

type Profile = Omit<Member['profile'], 'photo'> & { photoId?: string };
type Preferences = Member['preferences'] & { siteLanguage: Language };
type SupportTicket = Omit<Ticket, 'file'> & { attachmentId?: string };
export interface AccountService {
  profile: Operation<void, Profile>;
  update: Operation<Partial<Omit<Profile, 'email'>>, Profile>;
  requestEmailChange: Operation<{ email: string }>;
  uploadPhoto: Operation<{ file: File }, Attachment>;
  preferences: Operation<void, Preferences>;
  savePreferences: Operation<Partial<Preferences>, Preferences>;
  security: Operation<void, { twoFactorEnabled: boolean; pendingEmail?: string }>;
  changePassword: Operation<{ currentPassword: string; newPassword: string }>;
  setSecondFactor: Operation<{ enabled: boolean; proof: string }>;
  manage: Operation<{ action: 'deactivate' | 'delete'; proof: string }>;
  tickets: Operation<PageQuery, Page<SupportTicket>>;
  attachSupportFile: Operation<{ file: File; consent: true }, Attachment>;
  requestSupport: Operation<
    Required<Pick<Ticket, 'subject' | 'category' | 'description'>> &
      Pick<SupportTicket, 'scan' | 'attachmentId'>,
    SupportTicket
  >;
}

type AdminQuery = PageQuery & { query?: string; filters?: Record<string, string>; sort?: string };
type Decision = { id: string; reason: string };
type Publication =
  | { action: 'publish' | 'restore'; redactionReviewed: true }
  | { action: 'reject' | 'requestChanges' | 'escalate' | 'remove' | 'archive' | 'reviewFlags' };
type Edit = { id?: string; reason: string } & Pick<Entry, 'name' | 'category' | 'fields'>;
export interface AdminService {
  overview: Operation<
    void,
    { users: number; scans: number; pendingReports: number; openTickets: number }
  >;
  // Section covers users, reports, analysis, rules, feedback, learning and support.
  list: Operation<AdminQuery & { section: Section }, Page<Entry>>;
  detail: Operation<{ section: Section; id: string }, Entry>;
  user: Operation<Decision & { action: 'suspend' | 'restore' | 'remind' }>;
  moderate: Operation<Decision & Publication>;
  investigate: Operation<Decision & { action: 'retry' | 'escalate' | 'resolve'; notes?: string }>;
  testRule: Operation<
    Required<Pick<Entry, 'fields'>> & { sample: string },
    { matched: boolean; points: number }
  >;
  rule: Operation<Edit & { action: 'draft' | 'submit' | 'approve' | 'disable' }>;
  feedback: Operation<Decision & { action: 'assign' | 'resolve' }>;
  learning: Operation<Edit & { kind: 'Lesson' | 'Quiz' | 'Scenario'; action: 'draft' | 'publish' }>;
  ticket: Operation<
    Decision &
      (
        | { action: 'reply'; reply: string }
        | {
            action: 'assign' | 'resolve' | 'escalate' | 'reopen';
            agent: string;
            priority: string;
            notes?: string;
          }
      )
  >;
  analytics: Operation<
    { rangeDays: 7 | 30 },
    { activity: DailyCount[]; risks: RiskCounts; categories: Record<string, number> }
  >;
  health: Operation<void, { service: string; status: string; checkedAt: number }[]>;
  audit: Operation<AdminQuery, Page<Log>>;
  roles: Operation<void, { role: string; permissions: string[] }[]>;
  permissions: Operation<{ role: string; permissions: string[]; reason: string; proof: string }>;
  settings: Operation<void, Admin['settings']>;
  updateSettings: Operation<{ settings: Admin['settings']; reason: string }>;
}

export interface BackendServices {
  identity: IdentityService;
  dashboard: DashboardService;
  analysis: AnalysisService;
  history: HistoryService;
  community: CommunityService;
  learning: LearningService;
  account: AccountService;
  admin: AdminService;
}
