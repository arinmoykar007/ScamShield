import { ui } from '../../locales/ui';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { Go, Note, Row, Stats, Unavailable } from '../member/Shared';
import { useScans } from '../../features/scans/repository';
import { useSession } from '../../context/session';
import { titles, type Section, type Entry } from './model';
import { Listing } from './Controls';
import { Details } from './Details';
import { Editor, Library } from './Editor';
import { Audit, Bars, Health, Overview, Policy, Roles } from './Operations';
import '../../features/scans/scans.css';
import '../member/member.css';
import './admin.css';
const screens: Record<string, number> = {
  '': 1,
  users: 2,
  reports: 4,
  analysis: 7,
  rules: 9,
  feedback: 11,
  learning: 12,
  support: 15,
  analytics: 17,
  health: 18,
  audit: 19,
  roles: 20,
  settings: 21,
  profile: 21,
};
function counts(rows: Entry[], keys: string[], field: 'status' | 'category' = 'status') {
  return Object.fromEntries(keys.map((k) => [k, rows.filter((r) => r[field] === k).length]));
}
export default function AdminPages() {
  const { pathname, state } = useLocation(),
    { session } = useSession(),
    { admin } = useScans(),
    { t } = useTranslation();
  const [offline, set] = useState(() => !navigator.onLine);
  if (!admin || session.stage !== 'active' || session.role !== 'admin')
    return <Unavailable title="Access restricted" to="/login" />;
  if (offline)
    return (
      <SharedState
        state={{
          kind: 'Error',
          tone: 'warning',
          title: 'Service unavailable',
          description: 'Offline demo. Reconnect and retry.',
          action: 'Retry',
        }}
        onAction={() => set(!navigator.onLine)}
      />
    );
  const [, , part = '', id = '', extra] = pathname.split('/');
  const missing = <Unavailable title="Record unavailable" to="/admin" />;
  if (!Object.hasOwn(screens, part) || extra !== undefined) return missing;
  const section = part as Section;
  const rows = admin.records[section];
  const entry = rows?.find((r) => r.id === id);
  let screen = screens[part],
    content;
  if (part === 'learning') {
    const kind =
      entry?.fields?.Type ?? (id === 'quiz' ? 'Quiz' : id === 'scenario' ? 'Scenario' : 'Lesson');
    if (id && !entry && !['new', 'quiz', 'scenario', 'practice'].includes(id)) return missing;
    screen = id === 'practice' || kind !== 'Lesson' ? 14 : id ? 13 : 12;
    content =
      !id || id === 'practice' ? <Library practice={!!id} /> : <Editor kind={kind} entry={entry} />;
  } else if (part === 'rules' && (entry || id === 'new')) {
    screen = 10;
    content = <Editor entry={entry} kind="Rule" />;
  } else if (entry) {
    if (part !== 'feedback') screen++;
    content = <Details entry={entry} section={section} />;
  } else if (id && !(part === 'reports' && id === 'published')) return missing;
  else if (rows) {
    const published = id === 'published';
    if (published) screen = 6;
    const metrics =
      part === 'users'
        ? { Registered: rows.length, ...counts(rows, ['Active', 'Suspended', 'Unverified']) }
        : part === 'reports' && !published
          ? counts(rows, ['Pending', 'Under review', 'Published', 'Rejected'])
          : part === 'analysis'
            ? counts(rows, ['Message', 'Email', 'Screenshot', 'URL'], 'category')
            : part === 'support'
              ? counts(rows, ['Open', 'In progress', 'Resolved', 'Escalated'])
              : part === 'feedback'
                ? {
                    Helpful: 1248,
                    'Not helpful': 86,
                    'Missed indicators': rows.filter((r) => r.category === 'Missed indicator')
                      .length,
                    Pending: rows.filter((r) => r.status === 'Pending').length,
                  }
                : null;
    content = (
      <>
        {metrics && <Stats items={metrics} />}
        {part === 'reports' && (
          <Row>
            <Go to={published ? '/admin/reports' : '/admin/reports/published'}>
              {published ? 'Moderation queue' : 'Published reports'}
            </Go>
          </Row>
        )}
        {part === 'rules' && (
          <Row>
            <Go primary to="/admin/rules/new">
              Create detection rule
            </Go>
            <Go to="/admin/audit">Version history</Go>
          </Row>
        )}
        {part === 'analysis' && (
          <Bars
            title="Analysis volume · illustrative sample"
            labels={['Message', 'Email', 'Screenshot', 'URL']}
            values={[182, 126, 94, 80]}
            max={200}
          />
        )}
        {part === 'feedback' && (
          <p>Helpful ratings are illustrative aggregates independent of the queue.</p>
        )}
        <Listing
          section={section}
          rows={
            part === 'reports'
              ? rows.filter(
                  (r) => published === ['Published', 'Removed', 'Archived'].includes(r.status),
                )
              : rows
          }
          published={published}
        />
        {part === 'analysis' && (
          <Note title="Performance">
            Sample logs · {rows.filter((r) => r.status === 'Completed').length} {ui('of')}{' '}
            {rows.length} completed
          </Note>
        )}
        {part === 'rules' && (
          <Note title="Rule governance">
            Testing and approval are required for activation. Scores are illustrative. Version
            rollback is unavailable.
          </Note>
        )}
      </>
    );
  } else
    content =
      part === 'analytics' ? (
        <Overview analytics />
      ) : part === 'health' ? (
        <Health />
      ) : part === 'roles' ? (
        <Roles />
      ) : part === 'audit' ? (
        <Audit />
      ) : part === 'settings' || part === 'profile' ? (
        <Policy />
      ) : (
        <Overview />
      );
  return (
    <>
      <header className="member-heading">
        <strong className="ss-type-button-default">
          {t('Administration')} / 09.{screen}
        </strong>
        <h1 className="ss-type-display-small">{t(titles[screen - 1])}</h1>
        <p>{t('Demo workspace · Fictional data and client-side controls only.')}</p>
      </header>
      {state?.saved && <p role="status">{t('Local change recorded in audit log.')}</p>}
      {content}
      <footer className="ss-type-caption-default">
        {t('Illustrative admin data · No server authorization or external actions.')}
      </footer>
    </>
  );
}
