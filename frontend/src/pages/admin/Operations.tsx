import { useDecision } from './useDecision';
import { ui, numberText } from '../../locales/ui';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Checkbox, Switch, TextField } from '../../components/ui/forms';
import { DataTable } from '../../components/ui/tables/DataTable';
import { Panel, Row, Button, Note, Go, Pick, Search, Stats } from '../member/Shared';
import { staff, permissions, settings } from './model';
import { Facts, Listing } from './Controls';
import { useAdmin } from './useAdmin';
const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function Bars({
  title,
  values,
  labels = week,
  max,
}: {
  title: string;
  values: number[];
  labels?: string[];
  max: number;
}) {
  const { i18n } = useTranslation();
  const fmt = new Intl.NumberFormat(i18n.language);
  return (
    <Panel title={title}>
      <div
        className="member-chart"
        role="img"
        aria-label={
          ui(title) + ' · ' + labels.map((v, i) => ui(v) + ' ' + fmt.format(values[i])).join(', ')
        }
      >
        <div className="member-gridlines">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n}>{fmt.format((n * max) / 4)}</span>
          ))}
        </div>
        {values.map((v, i) => (
          <div className="member-bar" key={labels[i]}>
            <strong>{fmt.format(v)}</strong>
            <span data-peak={v === Math.max(...values)} style={{ height: (100 * v) / max + '%' }} />
            <b>{ui(labels[i])}</b>
          </div>
        ))}
      </div>
    </Panel>
  );
}
function download(name: string, data: unknown) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  link.download = 'demo-' + name + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function Overview({ analytics = false }: { analytics?: boolean }) {
  const { records: r } = useAdmin();
  const [range, set] = useState(analytics ? 'Last 30 days' : 'Last 7 days');
  const monthly = range === 'Last 30 days',
    values = monthly ? [1240, 1860, 2410, 2916] : [240, 360, 310, 420, 390, 480, 410];
  const scans = values.reduce((a, b) => a + b, 0);
  const totals: Record<string, string | number> = analytics
    ? {
        'Total scans': scans,
        'New users': monthly ? 1284 : 320,
        'Learning completion': monthly ? '64%' : '68%',
        'Quiz average': '82%',
      }
    : {
        'Total users': r.users.length,
        'Total scans': 48256,
        'Pending reports': r.reports.filter((x) => x.status === 'Pending').length,
        'Open tickets': r.support.filter((x) => x.status === 'Open').length,
      };
  const risk = ['Low', 'Moderate', 'High', 'Critical', 'Unknown'];
  return (
    <>
      {analytics && (
        <Row>
          <Pick
            label="Date range"
            options={['Last 7 days', 'Last 30 days']}
            value={range}
            set={set}
          />
          <Button onClick={() => download('analytics', { range, totals, values })}>
            Export analytics
          </Button>
        </Row>
      )}
      <Stats items={totals} />
      <p>{ui('Scan, engagement and risk figures are independent illustrative aggregates.')}</p>
      <Bars
        title={'Scan activity · ' + range}
        labels={monthly ? ['Week 1', 'Week 2', 'Week 3', 'Week 4'] : week}
        values={values}
        max={monthly ? 3200 : 800}
      />
      {analytics ? (
        <>
          <Bars
            title="Reported scam categories"
            labels={['Phishing', 'Payment', 'Jobs', 'Shopping', 'Impersonation']}
            values={monthly ? [342, 286, 214, 168, 125] : [80, 65, 54, 40, 30]}
            max={monthly ? 360 : 100}
          />
          <Panel title="Scanner usage and engagement">
            <Facts
              items={{
                'Message / Email': '38% / 26%',
                'Screenshot / URL': '19% / 17%',
                'Helpful feedback': '94%',
              }}
            />
          </Panel>
        </>
      ) : (
        <>
          <Panel title="Risk distribution">
            {[45, 25, 20, 8, 2].map((n, i) => (
              <div className="admin-risk" key={n}>
                <span>{ui(risk[i])}</span>
                <progress
                  aria-label={ui(risk[i])}
                  value={n}
                  max={100}
                  style={{
                    color:
                      'var(--ss-color-' +
                      [
                        'chart-green',
                        'chart-amber',
                        'risk-high-base',
                        'risk-critical-base',
                        'chart-slate',
                      ][i] +
                      ')',
                  }}
                />
                {numberText(n)}%
              </div>
            ))}
          </Panel>
          <Listing compact section="reports" rows={r.reports} />
          <Panel title="Requires attention">
            <Facts
              items={{
                'Service health': 'URL reputation degraded',
                'Analysis issues':
                  r.analysis.filter((x) => ['Partial', 'Failed', 'Escalated'].includes(x.status))
                    .length + ' pending investigations',
              }}
            />
            <Row>
              <Go primary to="/admin/reports">
                Review reports
              </Go>
              <Go to="/admin/users">Manage users</Go>
              <Go to="/admin/analytics">View analytics</Go>
            </Row>
          </Panel>
        </>
      )}
    </>
  );
}
export function Health() {
  const [last, refresh] = useState('14 Dec 2026 · 10:30'),
    [open, set] = useState(true);
  return (
    <>
      <Panel title="Service health">
        <Facts
          items={{
            'Backend API': 'Operational · 120 ms',
            Database: 'Operational · 24 ms',
            Authentication: 'Operational',
            OCR: 'Operational',
            'Detection engine': 'Operational',
            'URL reputation': 'Degraded · investigation open',
            Notifications: 'Operational',
            'File storage': 'Operational',
          }}
        />
        <Row>
          <Button onClick={() => refresh(new Date().toLocaleTimeString())}>Refresh health</Button>
          <Button appearance="secondary" onClick={() => set(!open)}>
            {open ? 'Hide incidents' : 'View incidents'}
          </Button>
        </Row>
        <p role="status">Static example · Last check {last}</p>
      </Panel>
      <Bars title="Request errors" values={[2, 3, 1, 4, 2, 8, 3]} max={8} />
      {open && (
        <Panel title="Incident details">
          <Facts items={{ Incident: 'INC-008 · URL reputation', Uptime: '99.8% illustrative' }} />
        </Panel>
      )}
    </>
  );
}
export function Audit() {
  const { logs } = useAdmin(),
    { i18n } = useTranslation();
  const [q, set] = useState(''),
    [action, select] = useState('All');
  const rows = logs.filter(
    (r) =>
      (action === 'All' || r.action === action) &&
      [r.target, r.action, r.actor].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <Panel title="Administrative audit trail">
        <Row>
          <Search value={q} set={set} placeholder="Search logs" />
          <Pick
            label="Action filter"
            options={['All', ...new Set(logs.map((l) => l.action))]}
            value={action}
            set={select}
          />
          <Button
            onClick={() =>
              download(
                'audit',
                rows.map(({ actor, action, target, time }) => ({ actor, action, target, time })),
              )
            }
          >
            Export audit logs
          </Button>
        </Row>
        {rows.length ? (
          <DataTable
            label="Audit logs"
            rows={rows}
            noun="records"
            pageSize={4}
            columns={[
              { key: 'actor', header: 'Administrator', cell: (r) => r.actor },
              { key: 'action', header: 'Action', cell: (r) => ui(r.action) },
              { key: 'target', header: 'Target', cell: (r) => r.target },
              {
                key: 'time',
                header: 'Time',
                value: (r) => r.time,
                cell: (r) => new Date(r.time).toLocaleString(i18n.language),
              },
              {
                key: 'result',
                header: 'Result',
                cell: (r) => (
                  <details>
                    <summary>{ui('Success')}</summary>
                    {r.reason}
                  </details>
                ),
              },
            ]}
          />
        ) : (
          <Button
            onClick={() => {
              set('');
              select('All');
            }}
          >
            Reset filters
          </Button>
        )}
      </Panel>
      <Note title="Audit protection">
        Session-only history. No editing or removal controls. Export excludes reasons.
      </Note>
    </>
  );
}
export function Roles() {
  const { roles } = useAdmin();
  const code = useRef<HTMLInputElement>(null);
  const [index, select] = useState(1),
    [grants, set] = useState(roles[1]);
  const d = useDecision();
  return (
    <>
      <div className="scan-pair">
        {staff.map((name, i) => (
          <Panel title={name} key={name}>
            <p>
              {
                [
                  'Platform administration',
                  'Community moderation',
                  'Learning and quizzes',
                  'Support tickets',
                  'Rules and investigations',
                  'Read-only analytics',
                ][i]
              }
            </p>
            <Button
              disabled={!i}
              onClick={() => {
                select(i);
                set(roles[i]);
              }}
            >
              {i ? 'Manage permissions' : 'Locked'}
            </Button>
          </Panel>
        ))}
      </div>
      <Panel title="Permission matrix">
        <DataTable
          label="Permission matrix"
          rows={permissions.map((id) => ({ id }))}
          columns={[
            { key: 'perm', header: 'Permission', cell: (r) => ui(r.id) },
            ...staff.slice(1).map((s, i) => ({
              key: s,
              header: s,
              cell: (r: { id: string }) => (roles[i + 1].includes(r.id) ? ui('Yes') : '—'),
            })),
          ]}
        />
      </Panel>
      <Panel title={staff[index]}>
        <p>Illustrative role matrix only. Your demo administrator access cannot be changed here.</p>
        {permissions.map((p) => (
          <Checkbox
            key={p}
            label={p}
            checked={grants.includes(p)}
            onChange={() =>
              set(grants.includes(p) ? grants.filter((v) => v !== p) : [...grants, p])
            }
          />
        ))}
        <TextField
          ref={code}
          autoComplete="off"
          label="Confirm demo identity"
          description="Use only the fictional word DEMO."
        />
        {d.field}
        <Row>
          <Button
            onClick={() => {
              if (!code.current) return;
              const ok = code.current.value === 'DEMO';
              code.current.value = '';
              if (!ok) return d.warn('Type DEMO to verify the simulated identity.');
              d.request({ section: 'roles', index, grants, action: 'Save permissions' });
            }}
          >
            Save permissions
          </Button>
          <Button appearance="secondary" onClick={() => set(roles[index])}>
            Cancel
          </Button>
        </Row>
        {d.feedback}
      </Panel>
    </>
  );
}
export function Policy() {
  const { settings: current } = useAdmin(),
    d = useDecision();
  const [p, set] = useState(current);
  return (
    <>
      <Panel title="Platform security settings">
        <Facts
          items={{
            'Administrator 2FA': 'Always on · Locked',
            'Report moderation': 'Always on · Locked',
            'Privacy review': 'Always on · Locked',
          }}
        />
        {(['maintenance', 'alerts', 'pause'] as const).map((k, i) => (
          <Switch
            key={k}
            label={['Maintenance mode', 'Critical notifications', 'Registration pause'][i]}
            checked={p[k]}
            onChange={() => set({ ...p, [k]: !p[k] })}
          />
        ))}
      </Panel>
      <Panel title="Policy preferences">
        <p>Preview only. No changes to actual access, service availability or retention.</p>
        <Row>
          <Pick
            label="Session timeout"
            options={['15 minutes', '30 minutes', '60 minutes']}
            value={p.timeout}
            set={(timeout) => set({ ...p, timeout })}
          />
          <Pick
            label="Data retention"
            value={p.retention}
            options={['30 days', '60 days', '90 days']}
            set={(retention) => set({ ...p, retention })}
          />
        </Row>
        <TextField
          label="Maintenance announcement"
          maxLength={140}
          value={p.announcement}
          onChange={(e) => set({ ...p, announcement: e.target.value })}
        />
        {d.field}
        <Row>
          <Button
            onClick={() => d.request({ section: 'settings', policy: p, action: 'Save settings' })}
          >
            Save settings
          </Button>
          <Button appearance="secondary" onClick={() => set(settings)}>
            Restore defaults
          </Button>
          <Button appearance="outline" onClick={() => set(current)}>
            Cancel
          </Button>
        </Row>
        {d.feedback}
      </Panel>
    </>
  );
}
