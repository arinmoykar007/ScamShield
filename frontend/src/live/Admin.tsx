import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { z } from 'zod';
import { workspaces } from '../routes/manifest';
import { PageHeader } from '../components/ui/layout/Layout';
import { Panel, Row, Stats, Button, Note } from '../pages/member/Shared';
import { SearchField } from '../components/ui/forms';
import { Pick } from '../pages/member/Shared';
import { Facts } from '../pages/admin/Controls';
import { Bars } from '../pages/admin/Operations';
import { DataTable } from '../components/ui/tables/DataTable';
import { Pagination } from '../components/ui/tables/Controls';
import { StatusBadge } from '../components/shared/risk/Indicators';
import { ui } from '../locales/ui';
import { Resource, Field, Task } from './Controls';
import { change, id, str, num, bool, page, type Query } from '../services/live';
import Settings from './Settings';
import '../pages/admin/admin.css';
const overview = z.object({ users: num, scans: num, pendingReports: num, openTickets: num });
const policy = z.object({ aiEnabled: bool, reportsEnabled: bool });
const health = z.object({
  providers: z
    .array(
      z.object({
        name: str,
        status: str,
        used: num.nullable(),
        limit: num,
        tokens: num.nullable(),
        minute: num,
        minuteTokens: num,
        model: str.optional(),
        neurons: num.nullable().optional(),
        neuronLimit: num.optional(),
        syntheticOnly: bool.optional(),
        rpm: num,
        tpm: num,
        tpd: num,
        cooldown: num,
        lastSuccess: num.nullable(),
        latency: num.nullable(),
        error: str.nullable(),
        recovered: num.nullable(),
      }),
    )
    .optional(),
  database: bool,
  uptimeSeconds: num,
  ai: str,
  email: str,
  ocr: str,
  reputation: str,
  latency: z
    .object({ ai: num.optional(), ocr: num.optional(), reputation: num.optional() })
    .optional(),
});
const lesson = z.object({ id, title: str, published: bool }).array();
const topics = z.array(z.object({ id, title: str }));
const counts = z.array(z.object({ _id: str, count: num }));
const analytics = z.object({
  rangeDays: num,
  scans: z.object({ risk: counts, scanner: counts, daily: counts }).optional(),
  reports: z.array(z.object({ _id: z.object({ category: str, status: str }), count: num })),
  activity: z.object({ activeUsers: num, logins: num }),
  learning: z.object({ completed: num, averageScore: num.nullable() }),
});
const audit = page(
  z.object({ id, actor: str.optional(), target: str.optional(), action: str, date: num }),
);
const entry = z.object({
  _id: id.optional(),
  id: id.optional(),
  name: str.optional(),
  role: str.optional(),
  suspended: bool.optional(),
  verified: bool.optional(),
  createdAt: str.optional(),
  title: str.optional(),
  status: str.optional(),
  category: str.optional(),
  subject: str.optional(),
  feedback: str.optional(),
  severity: str.optional(),
  kind: str.optional(),
  release: str.optional(),
  phase: str.optional(),
  indicators: z.array(z.object({ label: str, pattern: str })).optional(),
});
const list = page(entry).extend({ active: str.nullish() });
const detail = entry.extend({
  description: str.optional(),
  email: str.optional(),
  publish: bool.optional(),
  messages: z.array(z.object({ staff: bool, text: str })).optional(),
  evidence: z.object({ kind: str, severity: str, status: str }).nullish(),
});
type Entry = z.infer<typeof detail>;
function Action({
  path,
  title,
  reload,
  children,
  build,
}: {
  path: string;
  title: string;
  reload: () => void;
  children?: ReactNode;
  build: (v: Record<string, string>) => object;
}) {
  return (
    <Task
      title={title}
      submit={async ({ password, code, ...v }) => {
        const payload = build(v);
        await change('admin/' + path, {
          password,
          code,
          reason: 'review',
          ...(path.endsWith('/status') ? payload : { change: payload }),
        });
        reload();
      }}
    >
      {children}
      <p>Review action · use a fresh authenticator code for every change.</p>
      <div className="scan-pair">
        <Field
          type="password"
          name="password"
          label="Administrator password"
          autoComplete="current-password"
        />
        <Field
          type="password"
          name="code"
          label="Fresh code"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
        />
      </div>
    </Task>
  );
}
function Review({
  item: r,
  path,
  reload,
  active,
}: {
  item: Entry;
  path: string;
  reload: () => void;
  active?: string | null;
}) {
  const section = path.split('/')[0];
  const actions =
    section === 'rules'
      ? r.phase === 'draft'
        ? ['approve', 'reject']
        : r.phase === 'approved'
          ? ['publish']
          : r.phase === 'published'
            ? [active === r._id ? 'deactivate' : 'activate']
            : []
      : section === 'users'
        ? r.role === 'user'
          ? [r.suspended ? 'restore' : 'suspend']
          : []
        : section === 'reports'
          ? r.status === 'pending'
            ? [...(r.publish ? ['publish'] : []), 'reject']
            : r.status === 'published'
              ? ['remove']
              : []
          : section === 'support'
            ? r.status === 'open'
              ? ['reply', 'resolve']
              : ['reopen']
            : ['review'];
  const [action, pick] = useState(actions[0]);
  return (
    <Panel title="Review">
      {section === 'users' ? (
        <Facts
          items={{
            Name: r.name,
            Email: r.email,
            Role: r.role,
            Registered: r.createdAt && new Date(r.createdAt).toLocaleDateString(),
            Status: <StateBadge value={userState(r)} />,
          }}
        />
      ) : (
        <p className="connected-copy">
          {r.name ?? r.title ?? r.subject ?? r.release ?? r.feedback} ·{' '}
          {r.email ?? r.status ?? r.phase ?? r.kind}
        </p>
      )}
      {r.description && <p className="connected-copy">{r.description}</p>}
      {r.evidence && (
        <p>
          Evidence · {r.evidence.kind} · {r.evidence.severity} · {r.evidence.status}
        </p>
      )}
      {r.messages?.map((m, i) => (
        <p key={i} className="connected-copy">
          {m.staff ? 'Staff' : 'Member'} · {m.text}
        </p>
      ))}
      {r.indicators?.map((i) => (
        <p key={i.pattern}>
          {i.label} · {i.pattern} · 0 points
        </p>
      ))}
      {actions.length ? (
        <Action
          path={path + (section === 'users' ? '/status' : '')}
          title="Confirm action"
          reload={reload}
          build={(v) =>
            section === 'feedback'
              ? { reviewed: true }
              : {
                  action,
                  ...(action === 'reply' ? { text: v.text } : {}),
                  ...(section === 'reports' && action === 'publish'
                    ? { redactionReviewed: true }
                    : {}),
                }
          }
        >
          <label className="connected-field">
            Action
            <select value={action} onChange={(e) => pick(e.target.value)}>
              {actions.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          {action === 'reply' && <Field name="text" label="Reply" multiline />}
          {section === 'reports' && action === 'publish' && (
            <label>
              <input type="checkbox" required /> I reviewed redaction and publication consent.
            </label>
          )}
        </Action>
      ) : (
        <p>No further actions available.</p>
      )}
    </Panel>
  );
}
const directory = page(
  z.object({
    id,
    name: str,
    role: z.enum(['admin', 'user']),
    verified: bool,
    suspended: bool,
    createdAt: str,
  }),
).extend({ counts: z.object({ active: num, suspended: num, unverified: num }) });
function userState(r: Entry) {
  return r.suspended ? 'Suspended' : r.verified ? 'Active' : 'Unverified';
}
function StateBadge({ value }: { value: string }) {
  const label = value.charAt(0).toUpperCase() + value.slice(1);
  return (
    <StatusBadge
      label={ui(label)}
      tone={
        ['Suspended', 'Rejected', 'Removed'].includes(label)
          ? 'Danger'
          : ['Active', 'Resolved', 'Published', 'Approved'].includes(label)
            ? 'Success'
            : ['Unverified', 'Pending', 'Open'].includes(label)
              ? 'Warning'
              : 'Neutral'
      }
    />
  );
}
const initial = { status: 'All', role: 'All', order: 'Newest first', query: '' };
function Directory() {
  const [draft, edit] = useState(''),
    [filters, set] = useState(initial),
    [p, go] = useState(1),
    [selected, select] = useState('');
  function filter(next: Partial<typeof initial>) {
    go(1);
    select('');
    set({ ...filters, ...next });
  }
  const query: Query = {
    page: p,
    pageSize: 4,
    order: filters.order === 'Oldest first' ? 'oldest' : 'newest',
  };
  if (filters.query) query.query = filters.query;
  if (filters.status !== 'All') query.status = filters.status.toLowerCase();
  if (filters.role !== 'All') query.role = filters.role === 'Administrator' ? 'admin' : 'user';
  return (
    <>
      <Resource path="admin/users" schema={directory} query={query}>
        {(d, reload) => (
          <>
            <Stats
              items={{
                Registered: d.counts.active + d.counts.suspended + d.counts.unverified,
                Active: d.counts.active,
                Suspended: d.counts.suspended,
                Unverified: d.counts.unverified,
              }}
            />
            <Panel title="Registered users">
              <form
                className="directory-controls"
                onSubmit={(e) => {
                  e.preventDefault();
                  filter({ query: draft.trim() });
                }}
              >
                <SearchField
                  label="Search"
                  autoComplete="off"
                  value={draft}
                  maxLength={254}
                  onChange={(e) => edit(e.target.value)}
                  onSearchValue={(v) => {
                    edit(v);
                    filter({ query: v.trim() });
                  }}
                  placeholder="Name, ID or exact email"
                />
                <Pick
                  label="Status"
                  options={['All', 'Active', 'Suspended', 'Unverified']}
                  value={filters.status}
                  set={(status) => filter({ status })}
                />
                <Pick
                  label="Role"
                  options={['All', 'Member', 'Administrator']}
                  value={filters.role}
                  set={(role) => filter({ role })}
                />
                <Pick
                  label="Sort by registration"
                  options={['Newest first', 'Oldest first']}
                  value={filters.order}
                  set={(order) => filter({ order })}
                />
                <Button type="submit" leadingIcon="Search">
                  Search
                </Button>
              </form>
              {(Object.keys(initial) as (keyof typeof initial)[]).some(
                (k) => initial[k] !== filters[k],
              ) && (
                <Row>
                  <Button
                    appearance="link"
                    onClick={() => {
                      edit('');
                      filter(initial);
                    }}
                  >
                    Reset filters
                  </Button>
                </Row>
              )}
              {!d.items.length ? (
                <p role="status">{ui('No matching records')}</p>
              ) : (
                <DataTable
                  label="Registered users"
                  rows={d.items}
                  selected={selected}
                  columns={[
                    {
                      key: 'name',
                      header: 'User / ID',
                      cell: (r) => (
                        <div className="directory-user">
                          <strong>{r.name}</strong>
                          <small>{r.id}</small>
                        </div>
                      ),
                    },
                    {
                      key: 'role',
                      header: 'Role',
                      cell: (r) => ui(r.role === 'admin' ? 'Administrator' : 'Member'),
                    },
                    {
                      key: 'status',
                      header: 'Status',
                      cell: (r) => <StateBadge value={userState(r)} />,
                    },
                    {
                      key: 'date',
                      header: 'Registered',
                      cell: (r) => new Date(r.createdAt).toLocaleDateString(),
                    },
                    {
                      key: 'action',
                      header: 'Action',
                      cell: (r) => (
                        <Button
                          size="small"
                          appearance="link"
                          aria-label={ui('Review') + ' ' + r.name}
                          onClick={() => select(r.id)}
                        >
                          Review
                        </Button>
                      ),
                    },
                  ]}
                />
              )}
              <Pagination
                total={d.total}
                page={p}
                pageSize={d.pageSize}
                noun="users"
                onPage={(n) => {
                  select('');
                  go(n);
                }}
              />
            </Panel>
            {selected && (
              <Resource path={'admin/users/' + selected} schema={detail}>
                {(r) => (
                  <Review
                    item={r}
                    path={'users/' + selected}
                    reload={() => {
                      select('');
                      reload();
                    }}
                  />
                )}
              </Resource>
            )}
          </>
        )}
      </Resource>
    </>
  );
}
const statuses: Record<string, string[]> = {
  reports: ['pending', 'published', 'rejected', 'removed'],
  support: ['open', 'resolved'],
};
const queueTitles: Record<string, string> = {
  reports: 'Moderation queue',
  rules: 'Version history',
  feedback: 'Feedback queue',
  support: 'Support tickets',
};
function Queue({ section }: { section: string }) {
  const [p, go] = useState(1),
    [filter, set] = useState<Query>({}),
    [selected, select] = useState('');
  return (
    <>
      {statuses[section] && (
        <Row>
          {statuses[section].map((status) => (
            <Button
              key={status}
              appearance={filter.status === status ? 'primary' : 'outline'}
              onClick={() => {
                go(1);
                set({ status });
                select('');
              }}
            >
              {status}
            </Button>
          ))}
        </Row>
      )}
      <Resource path={'admin/' + section} schema={list} query={{ page: p, pageSize: 4, ...filter }}>
        {(data, reload) => {
          function update() {
            select('');
            reload();
          }
          const chosen = data.items.find((r) => (r.id ?? r._id) === selected);
          const path = section + '/' + selected;
          return (
            <>
              {section === 'rules' && (
                <Panel title="Detection rules">
                  <p>
                    Version history · Independent review required. Supplemental indicators do not
                    change risk scores.
                  </p>
                  <Action
                    path="rules"
                    title="Create draft"
                    reload={update}
                    build={(v) => ({ indicators: [{ label: v.label, pattern: v.pattern }] })}
                  >
                    <Field
                      name="label"
                      label="Category"
                      options={['pressure', 'credentials', 'identity', 'payment', 'offer', 'link']}
                    />
                    <Field name="pattern" label="Literal pattern" minLength={3} maxLength={64} />
                  </Action>
                </Panel>
              )}
              <Panel title={queueTitles[section]}>
                {data.items.length ? (
                  <DataTable
                    label={queueTitles[section]}
                    selected={selected}
                    rows={data.items.map((r) => ({ ...r, id: id.parse(r.id ?? r._id) }))}
                    columns={[
                      {
                        key: 'title',
                        header:
                          section === 'rules'
                            ? 'Release'
                            : section === 'support'
                              ? 'Subject'
                              : section === 'feedback'
                                ? 'Feedback'
                                : 'Title',
                        cell: (r) => (
                          <strong className="directory-user">
                            {r.title ?? r.subject ?? r.release ?? r.feedback}
                          </strong>
                        ),
                      },
                      {
                        key: 'category',
                        header:
                          section === 'rules'
                            ? 'Indicators'
                            : section === 'feedback'
                              ? 'Scanner'
                              : 'Category',
                        cell: (r) =>
                          r.indicators?.map((i) => i.label).join(', ') ?? r.category ?? r.kind,
                      },
                      {
                        key: 'status',
                        header: section === 'feedback' ? 'Risk' : 'Status',
                        cell: (r) => (
                          <StateBadge
                            value={
                              r.id === data.active
                                ? 'Active'
                                : (r.phase ?? r.status ?? r.severity ?? 'Unknown')
                            }
                          />
                        ),
                      },
                      {
                        key: 'review',
                        header: 'Action',
                        cell: (r) => (
                          <Button size="small" appearance="link" onClick={() => select(r.id)}>
                            Review
                          </Button>
                        ),
                      },
                    ]}
                  />
                ) : (
                  <p role="status">{ui('No matching records')}</p>
                )}
                <Pagination
                  total={data.total}
                  page={p}
                  pageSize={data.pageSize}
                  noun="records"
                  onPage={(n) => {
                    select('');
                    go(n);
                  }}
                />
              </Panel>
              {chosen &&
                (['rules', 'feedback'].includes(section) ? (
                  <Review
                    key={path}
                    path={path}
                    item={chosen}
                    reload={update}
                    active={data.active}
                  />
                ) : (
                  <Resource path={'admin/' + path} schema={detail}>
                    {(r) => <Review item={r} reload={update} path={path} />}
                  </Resource>
                ))}
            </>
          );
        }}
      </Resource>
    </>
  );
}
function Content() {
  const [selected, select] = useState('');
  return (
    <Resource path="admin/lessons" schema={lesson}>
      {(data, reload) => {
        const current = data.find((l) => l.id === selected);
        return (
          <>
            <Panel title="Learning content">
              <label className="connected-field">
                Lesson
                <select value={selected} onChange={(e) => select(e.target.value)}>
                  <option value="">Choose a lesson</option>
                  {data.map((l) => (
                    <option value={l.id} key={l.id}>
                      {l.title} · {l.published ? 'Published' : 'Hidden'}
                    </option>
                  ))}
                </select>
              </label>
            </Panel>
            {!current && (
              <Resource path="learning/modules" schema={topics}>
                {(modules) => (
                  <div className="scan-pair">
                    {modules.map((m) => {
                      const lessons = data.filter((l) => l.id.startsWith(m.id + '-'));
                      if (!lessons.length) return null;
                      return (
                        <Panel key={m.id} title={m.title}>
                          <p>
                            {ui('Published')} · {lessons.filter((l) => l.published).length}/
                            {lessons.length}
                          </p>
                          <Button onClick={() => select(lessons[0].id)}>
                            {ui('Manage content')}
                          </Button>
                        </Panel>
                      );
                    })}
                  </div>
                )}
              </Resource>
            )}
            {current && (
              <Panel key={selected} title="Edit lesson">
                <Row>
                  <Button appearance="link" onClick={() => select('')}>
                    Learning content
                  </Button>
                </Row>
                <Action
                  title="Save lesson"
                  reload={reload}
                  path="lessons"
                  build={(v) => ({
                    id: selected,
                    title: v.title,
                    reading: v.reading,
                    published: !!v.published,
                  })}
                >
                  <Field name="title" label="Title" defaultValue={current.title} />
                  <Field name="reading" label="Replacement reading" multiline maxLength={5000} />
                  <Field
                    name="published"
                    label="Published"
                    type="checkbox"
                    defaultChecked={current.published}
                  />
                </Action>
              </Panel>
            )}
          </>
        );
      }}
    </Resource>
  );
}
function Activity({ d }: { d: z.infer<typeof analytics> }) {
  return (
    <>
      {d.scans && !d.scans.daily.length && (
        <Panel title="Scan activity">
          <p role="status">{ui('No activity yet')}</p>
        </Panel>
      )}
      <div className="scan-pair">
        {Object.entries(d.scans ?? {}).map(([name, rows]) =>
          rows.length ? (
            <Bars
              key={name}
              title={
                name === 'risk'
                  ? 'Risk distribution'
                  : name === 'scanner'
                    ? 'Scanner usage'
                    : 'Scan activity'
              }
              labels={rows.map((r) => (name === 'daily' ? r._id.slice(5) : r._id))}
              values={rows.map((r) => r.count)}
              max={Math.ceil(Math.max(...rows.map((r) => r.count)) / 4) * 4}
            />
          ) : null,
        )}
      </div>
      <Panel title="Reports">
        <DataTable
          label="Reports"
          rows={d.reports.map((r) => ({ ...r, id: r._id.category + '-' + r._id.status }))}
          columns={[
            { key: 'category', header: 'Category', cell: (r) => ui(r._id.category) },
            { key: 'status', header: 'Status', cell: (r) => <StateBadge value={r._id.status} /> },
            { key: 'count', header: 'Reports', cell: (r) => r.count },
          ]}
        />
      </Panel>
    </>
  );
}
function Screen({ section }: { section: string }) {
  const [p, go] = useState(1);
  switch (section) {
    case 'users':
      return <Directory />;
    case 'overview':
      return (
        <>
          <Resource path="admin/overview" schema={overview}>
            {(d) => (
              <Stats
                items={{
                  Users: d.users,
                  Scans: d.scans,
                  'Pending reports': d.pendingReports,
                  'Open tickets': d.openTickets,
                }}
              />
            )}
          </Resource>
          <Resource path="admin/analytics" schema={analytics}>
            {(d) => <Activity d={d} />}
          </Resource>
        </>
      );
    case 'learning':
      return <Content />;
    case 'audit':
      return (
        <Resource path="admin/audit" schema={audit} query={{ page: p }}>
          {(d) => (
            <Panel title="Security events">
              <DataTable
                label="Security events"
                rows={d.items}
                columns={[
                  { key: 'action', header: 'Action', cell: (r) => r.action },
                  { key: 'actor', header: 'Actor', cell: (r) => r.actor ?? '—' },
                  { key: 'target', header: 'Target', cell: (r) => r.target ?? '—' },
                  { key: 'date', header: 'Date', cell: (r) => new Date(r.date).toLocaleString() },
                ]}
              />
              <Pagination
                page={d.page}
                pageSize={d.pageSize}
                noun="events"
                total={d.total}
                onPage={go}
              />
            </Panel>
          )}
        </Resource>
      );
    case 'analysis':
    case 'analytics':
      return (
        <Resource path="admin/analytics" schema={analytics}>
          {(d) => (
            <>
              <Note title="Last 7 days">
                Aggregate counts only. Private analysis content is unavailable.
              </Note>
              {section === 'analysis' && d.scans ? (
                <Stats
                  items={Object.fromEntries(
                    ['Message', 'Email', 'Screenshot', 'URL'].map((kind) => [
                      kind,
                      d.scans?.scanner.find((r) => r._id === kind)?.count ?? 0,
                    ]),
                  )}
                />
              ) : (
                <Stats
                  items={{
                    'Active users': d.activity.activeUsers,
                    Logins: d.activity.logins,
                    Completed: d.learning.completed,
                    'Average score': d.learning.averageScore ?? '—',
                  }}
                />
              )}
              <Activity d={d} />
            </>
          )}
        </Resource>
      );
    case 'settings':
      return (
        <Resource path="admin/settings" schema={policy}>
          {(d, reload) => (
            <Panel title="System settings">
              <Action
                title="Update settings"
                path="settings"
                reload={reload}
                build={(v) => ({ aiEnabled: !!v.aiEnabled, reportsEnabled: !!v.reportsEnabled })}
              >
                <Field
                  name="aiEnabled"
                  label="Allow configured AI assistance"
                  type="checkbox"
                  defaultChecked={d.aiEnabled}
                />
                <Field
                  name="reportsEnabled"
                  label="Allow reports"
                  type="checkbox"
                  defaultChecked={d.reportsEnabled}
                />
              </Action>
            </Panel>
          )}
        </Resource>
      );
    case 'health':
      return (
        <Resource path="admin/health" schema={health}>
          {(d) => (
            <Panel title="System health">
              <Facts
                items={{
                  Database: <StateBadge value={d.database ? 'Active' : 'Unavailable'} />,
                  Uptime: d.uptimeSeconds + ' s',
                  'AI assistance': serviceStatus(d.ai, d.latency?.ai),
                  ...Object.fromEntries(
                    (d.providers ?? []).map((p) => [
                      p.name,
                      [
                        serviceStatus(p.status, p.latency ?? undefined),
                        p.model,
                        p.syntheticOnly && ui('Synthetic only'),
                        p.neuronLimit &&
                          ui('Daily neurons') + ' ' + (p.neurons ?? '—') + '/' + p.neuronLimit,
                        p.limit && 'Day ' + (p.used ?? '—') + '/' + p.limit,
                        p.limit && 'Minute ' + p.minute + '/' + p.rpm,
                        p.tpm && 'TPM ' + p.minuteTokens + '/' + p.tpm,
                        p.tokens !== null && 'TPD ' + p.tokens + '/' + p.tpd,
                        p.cooldown > 0 && 'Cooldown ' + p.cooldown + ' s',
                        p.lastSuccess && 'Last success ' + new Date(p.lastSuccess).toISOString(),
                        p.error && 'Last error ' + p.error,
                        p.recovered && 'Recovered ' + new Date(p.recovered).toISOString(),
                      ]
                        .filter(Boolean)
                        .join(' · '),
                    ]),
                  ),
                  Email: serviceStatus(d.email),
                  OCR: serviceStatus(d.ocr, d.latency?.ocr),
                  Reputation: serviceStatus(d.reputation, d.latency?.reputation),
                }}
              />
            </Panel>
          )}
        </Resource>
      );
    case 'roles':
      return (
        <Note title="Roles & permissions">
          Role changes require authorized server provisioning. No role changes are available here.
        </Note>
      );
    default:
      return <Queue section={section} />;
  }
}
function serviceStatus(value: string, ms?: number) {
  return (
    ui(
      value === 'resource'
        ? 'Resource limit'
        : value === 'configured_unprobed'
          ? 'Configured, awaiting check'
          : value.replaceAll('_', ' '),
    ) + (ms === undefined ? '' : ' · ' + ms + ' ms')
  );
}
export default function Admin() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[2] || 'overview';
  const page = workspaces.admin.find((r) => r.path === pathname);
  if (!page) return <Note title="Unavailable">Choose a supported administrator page.</Note>;
  return section === 'profile' ? (
    <Settings />
  ) : (
    <>
      <header className="member-heading">
        <PageHeader heading="h1" title={page.label} description={ui('Administrator workspace')} />
      </header>
      <Screen key={section} section={section} />
    </>
  );
}
