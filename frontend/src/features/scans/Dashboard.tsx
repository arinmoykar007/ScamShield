import i18n from 'i18next';
import { ui, numberText } from '../../locales/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Row, Stack } from '../../components/ui/layout/Layout';
import { DataTable } from '../../components/ui/tables/DataTable';
import { Button } from '../../components/ui/buttons';
import { ChartLegend } from '../../components/ui/charts/Charts';
import { Notification } from '../../components/ui/feedback/Notifications';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { presentation } from '../../components/shared/risk/risk';
import { useScans } from './repository';
import { day, daysAgo } from './analysis';
import { Panel, Choices, Metrics, NewScan, Rating, View } from './Common';

function Activity() {
  const { rows } = useScans();
  const [today] = useState(Date.now);
  const activity = Array.from({ length: 7 }, (_, i) => {
    const date = daysAgo(today, 6 - i);
    return {
      label: new Date(date).toLocaleDateString(i18n.language, { weekday: 'short' }),
      value: rows.filter((r) => day(r.date) === day(date)).length,
    };
  });
  const max = Math.max(1, ...activity.map((p) => p.value));
  let offset = 0;
  const items = Object.keys(presentation)
    .map((label, i) => {
      const value = rows.filter((r) => r.severity === label).length;
      return {
        label: ui(label) + ' · ' + numberText(value),
        value,
        fill:
          'var(--ss-color-' +
          ['chart-green', 'chart-amber', 'chart-red', 'risk-critical-base', 'chart-slate'][i] +
          ')',
      };
    })
    .filter((p) => p.value);
  const stops = items.map(({ value, fill }) => {
    const start = offset;
    offset += (100 * value) / rows.length;
    return fill + ' ' + start + '% ' + offset + '%';
  });
  return (
    <div className="scan-charts">
      <Panel title="Scan activity">
        <p>{ui('Saved scans · Last 7 days')}</p>
        {rows.length ? (
          <div className="scan-bars">
            {activity.map((p) => (
              <div key={ui(p.label)}>
                <strong>{numberText(p.value)}</strong>
                <span style={{ height: (p.value / max) * 72 + '%' }} />
                {p.label}
              </div>
            ))}
          </div>
        ) : (
          <p>{ui('No activity yet')}</p>
        )}
      </Panel>
      <Panel title="Risk distribution">
        <p>{ui('All saved scans · All time')}</p>
        {rows.length ? (
          <div className="scan-distribution">
            <div
              className="scan-ring"
              style={{ background: 'conic-gradient(' + stops.join(',') + ')' }}
            >
              <strong className="ss-type-data-metric">{numberText(rows.length)}</strong>
            </div>
            <ChartLegend items={items} />
          </div>
        ) : (
          <p>{ui('No risk data yet')}</p>
        )}
      </Panel>
    </div>
  );
}
export function Dashboard() {
  const { rows } = useScans();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        heading="h1"
        title={rows.length ? 'Welcome back!' : 'Welcome to ScamShield!'}
        description="Understand suspicious content before you act."
        actions={<NewScan />}
      />
      <Stack gap="tight">
        <h2 className="ss-type-heading-h3">{ui('Quick scan')}</h2>
        <Choices quick />
      </Stack>
      <Stack gap="tight">
        <Row spread>
          <h2 className="ss-type-heading-h3">{ui('Your scan overview')}</h2>
          <span>{ui('All time · Illustrative data')}</span>
        </Row>
        <Metrics rows={rows} />
      </Stack>
      <Activity />
      <div className="scan-recent">
        <Panel>
          <Row spread>
            <h2 className="ss-type-heading-h3">{ui('Recent scans')}</h2>
            <Button appearance="link" onClick={() => navigate('/history')}>
              View history
            </Button>
          </Row>
          {rows.length ? (
            <DataTable
              label="Recent scans"
              rows={rows.slice(0, 5)}
              columns={[
                { key: 'id', header: 'Scan ID', cell: (r) => r.id },
                { key: 'kind', header: 'Type', cell: (r) => ui(r.input.kind) },
                { key: 'risk', header: 'Risk / score', cell: (r) => <Rating record={r} /> },
                { key: 'status', header: 'Status', cell: (r) => ui(r.status) },
                { key: 'view', header: 'Details', cell: (r) => <View record={r} /> },
              ]}
            />
          ) : (
            <p>{ui('No scans yet. Save your first result to see it here.')}</p>
          )}
        </Panel>
        <Panel title="Safety tip">
          <strong>{ui('Verify independently')}</strong>
          <p>
            {ui(
              'Never share passwords or OTPs. Contact the organisation using an official channel.',
            )}
          </p>
          <p>{ui('Risk scores are warning indicators, not probabilities of fraud.')}</p>
          <Button appearance="outline" onClick={() => navigate('/notifications')}>
            Notifications
          </Button>
        </Panel>
      </div>
    </>
  );
}
export function Notifications() {
  const { notices, patch, read, rows } = useScans();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        heading="h1"
        title="Notifications"
        description="Review updates about your scans and example reports."
        actions={
          <Button disabled={!notices.some((n) => n.unread)} onClick={() => read()}>
            Mark all as read
          </Button>
        }
      />
      {notices.length ? (
        notices.map((n) => {
          const record = rows.find((r) => r.id === n.id);
          return (
            <Panel key={n.id}>
              <Notification
                kind="Item"
                message={{
                  title: n.title,
                  description: n.description ?? '',
                  tone: n.unread ? 'Unread' : 'Read',
                }}
                onDismiss={() => patch({ notices: notices.filter((item) => item !== n) })}
              />
              <Row>
                {n.unread && (
                  <Button appearance="link" onClick={() => read(n.id)}>
                    Mark as read
                  </Button>
                )}
                {record && <View record={record} />}
              </Row>
            </Panel>
          );
        })
      ) : (
        <SharedState
          state={{
            kind: 'Empty',
            tone: 'brand',
            title: 'No notifications yet',
            description: 'Updates will appear here when available.',
            action: 'Back to overview',
          }}
          onAction={() => navigate('/dashboard')}
        />
      )}
    </>
  );
}
