import { CategoryBars } from '../pages/community/CategoryBars';
import { Guidelines } from '../pages/community/Guidelines';
import { Pick, Button } from '../pages/member/Shared';
import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { DataTable } from '../components/ui/tables/DataTable';
import { ui } from '../locales/ui';
import Learning from './Learning';
import { categories, platforms } from '../pages/member/model';
import { Panel, Heading, Go, Stats, Row, Note } from '../pages/member/Shared';
import { str, num, id, change, page } from '../services/live';
import { Task, Field, Resource, Pager } from './Controls';
import Settings from './Settings';
const reports = page(z.object({ id, title: str, status: str, category: str, date: str }));
const posts = page(z.object({ id, title: str, description: str, date: str, platform: str }));
const insights = z.object({
  categories: z.record(str, num),
  activity: z.array(z.object({ date: str, count: num })),
});
function Community({ report }: { report: boolean }) {
  const [p, go] = useState(1),
    [params] = useSearchParams();
  const { pathname } = useLocation();
  const mine = pathname === '/community/mine',
    feed = pathname === '/community/feed',
    trends = pathname === '/community/trends';
  const [rangeDays, range] = useState('7');
  const [category, setCategory] = useState('All categories'),
    [platform, setPlatform] = useState('All platforms');
  if (pathname === '/community/guidelines') return <Guidelines live />;
  const scan = id.safeParse(params.get('scan'));
  return (
    <>
      <Heading
        code={mine ? '06.9' : feed ? '06.6' : trends ? '06.8' : report ? '06.3' : '06.1'}
        title={
          mine
            ? 'My reports'
            : feed
              ? 'Community scam feed'
              : trends
                ? 'Trending scams'
                : report
                  ? 'Report a scam'
                  : 'Community reports'
        }
        description="Private tracking and anonymous, moderated community summaries."
      />
      <Row>
        <Go to="/community">Community reports</Go>
        <Go primary to="/report">
          Report a scam
        </Go>
        <Go to="/community/feed">Explore reports</Go>
        <Go to="/community/trends">Community insights</Go>
        <Go to="/community/mine">My reports</Go>
        <Go link to="/community/guidelines">
          Community guidelines
        </Go>
      </Row>
      {report || mine ? (
        <Resource path="reports" schema={reports} query={{ page: p }}>
          {(d, reload) => (
            <>
              {!mine && (
                <Panel title="Report a scam">
                  <Task
                    title="Submit report"
                    submit={async (v) => {
                      await change('reports', {
                        title: v.title,
                        description: v.description,
                        category: v.category,
                        platform: v.platform,
                        publish: !!v.publish,
                        processingConsent: true,
                        ...(scan.success && v.attach ? { evidenceId: scan.data } : {}),
                      });
                      go(1);
                      reload();
                    }}
                  >
                    <div className="scan-pair">
                      <Field name="category" label="Category" options={categories} />
                      <Field name="platform" label="Platform" options={platforms} />
                    </div>
                    <Field name="title" label="Title" minLength={3} maxLength={120} />
                    <Field
                      name="description"
                      label="Description · at least 10 characters"
                      multiline
                    />
                    <Note title="Privacy">
                      Remove names, contacts, credentials and original messages. Staff review
                      private reports. No external complaint is filed.
                    </Note>
                    {scan.success && (
                      <Field
                        type="checkbox"
                        name="attach"
                        label="Include retained scan evidence for staff"
                      />
                    )}
                    <Field
                      type="checkbox"
                      name="publish"
                      label="Allow anonymous publication of category and platform after moderation"
                    />
                    <label>
                      <input type="checkbox" required /> I consent to processing this report.
                    </label>
                  </Task>
                </Panel>
              )}
              {mine && !d.total ? (
                <>
                  <Panel title="No reports submitted yet">
                    <Row>
                      <Go primary to="/report">
                        Submit your first report
                      </Go>
                      <Go to="/community/feed">Explore community</Go>
                    </Row>
                  </Panel>
                  <Note title="Privacy" tone="good">
                    Only moderated category and platform summaries appear here. Reports are
                    unverified.
                  </Note>
                </>
              ) : (
                <Panel title="My reports">
                  <DataTable
                    label="My reports"
                    rows={d.items}
                    columns={[
                      { key: 'title', header: 'Title', cell: (r) => <strong>{r.title}</strong> },
                      { key: 'category', header: 'Category', cell: (r) => ui(r.category) },
                      {
                        key: 'date',
                        header: 'Date',
                        cell: (r) => new Date(r.date).toLocaleDateString(),
                      },
                      { key: 'status', header: 'Status', cell: (r) => ui(r.status) },
                    ]}
                  />
                  {d.total > 0 && <Pager data={d} go={go} />}
                </Panel>
              )}
            </>
          )}
        </Resource>
      ) : (
        <>
          {trends && (
            <>
              <Row>
                {['7', '30'].map((value) => (
                  <Button
                    key={value}
                    aria-pressed={rangeDays === value}
                    appearance={rangeDays === value ? 'primary' : 'secondary'}
                    onClick={() => range(value)}
                  >
                    {value === '7' ? 'Last 7 days' : 'Last 30 days'}
                  </Button>
                ))}
              </Row>
              <Resource path="community/insights" schema={insights} query={{ rangeDays }}>
                {(d) => (
                  <Panel title="Most reported categories">
                    <CategoryBars
                      points={Object.entries(d.categories)
                        .map(([label, value]) => ({ label, value }))
                        .sort((a, b) => b.value - a.value)}
                    />
                  </Panel>
                )}
              </Resource>
              <Note title="Data limitations" tone="warning">
                {ui('Counts reflect moderated reports only. They do not measure fraud prevalence.')}
              </Note>
            </>
          )}
          {!feed && !trends && (
            <Resource path="community/insights" schema={insights}>
              {(d) => (
                <>
                  <Resource path="reports" schema={reports} query={{ pageSize: 1 }}>
                    {(own) => (
                      <Stats
                        items={{
                          'My reports': own.total,
                          'Last 7 days': d.activity.reduce((n, r) => n + r.count, 0),
                          Categories: Object.keys(d.categories).length,
                          'Active days': d.activity.length,
                        }}
                      />
                    )}
                  </Resource>
                  <Panel title="Community insights">
                    <p>Last 7 days · {d.activity.reduce((a, b) => a + b.count, 0)} reports</p>
                    {Object.keys(d.categories).length ? (
                      <Stats items={d.categories} />
                    ) : (
                      <p role="status">{ui('No activity yet')}</p>
                    )}
                  </Panel>
                </>
              )}
            </Resource>
          )}
          {feed && (
            <Panel title="Filters">
              <div className="scan-pair">
                <Pick
                  label="Category"
                  options={['All categories', ...categories]}
                  value={category}
                  set={(v) => {
                    go(1);
                    setCategory(v);
                  }}
                />
                <Pick
                  label="Platform"
                  options={['All platforms', ...platforms]}
                  value={platform}
                  set={(v) => {
                    go(1);
                    setPlatform(v);
                  }}
                />
              </div>
            </Panel>
          )}
          {!trends && (
            <Resource
              path="community"
              schema={posts}
              query={{
                page: p,
                ...(category === 'All categories' ? {} : { category }),
                ...(platform === 'All platforms' ? {} : { platform }),
              }}
            >
              {(d) => (
                <>
                  {!d.items.length && (
                    <Panel title="Community reports">
                      <p role="status">{ui('No matching records')}</p>
                    </Panel>
                  )}
                  {d.items.map((r) => (
                    <Panel key={r.id} title={r.title}>
                      {r.platform} · {r.date}
                      <p>{r.description}</p>
                    </Panel>
                  ))}
                  {d.total > 0 && <Pager data={d} go={go} />}
                </>
              )}
            </Resource>
          )}
          <Note title="Privacy">
            Only moderated category and platform summaries appear here. Reports are unverified.
          </Note>
        </>
      )}
    </>
  );
}
export default function Member() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/learning')) return <Learning />;
  if (pathname.startsWith('/settings') || pathname.startsWith('/profile')) return <Settings />;
  return <Community report={pathname.startsWith('/report')} />;
}
