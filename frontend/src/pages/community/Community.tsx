import { ui } from '../../locales/ui';
import { useState } from 'react';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { Pagination } from '../../components/ui/tables/Controls';
import { SharedState } from '../../components/ui/feedback/SharedState';
import {
  Heading,
  Panel,
  Go,
  Row,
  Button,
  Note,
  Stats,
  Search,
  Pick,
  Copy,
  Unavailable,
  Official,
} from '../member/Shared';
import { useMember } from '../member/useMember';
import { platforms } from '../member/model';
import { feed, filter, initial, types, ranges } from './feed';
import { Reporting, Tracking } from './Reporting';

function Card({ item: r, detail = false }: { item: (typeof feed)[number]; detail?: boolean }) {
  const { reactions, flags, update } = useMember();
  const [flag, ask] = useState(false),
    [reason, setReason] = useState('Personal information');
  function action(label: string, n?: number) {
    const key = r.id + label,
      active = reactions.includes(key);
    return (
      <Button
        appearance={active ? 'outline' : 'secondary'}
        aria-pressed={active}
        onClick={() =>
          n === undefined && !active
            ? ask(true)
            : update({
                reactions: active ? reactions.filter((k) => k !== key) : [...reactions, key],
                ...(active && n === undefined
                  ? {
                      flags: Object.fromEntries(
                        Object.entries(flags).filter(([id]) => id !== r.id),
                      ),
                    }
                  : {}),
              })
        }
      >
        {n === undefined ? (active ? 'Flagged locally' : label) : label + ' · ' + n}
      </Button>
    );
  }
  return (
    <Panel title={r.title}>
      <p>
        {r.category} · {r.platform} · Anonymized example
        {detail &&
          ' · Published in demo feed ' +
            (r.age ? r.age + (r.age === 1 ? ' day ago' : ' days ago') : 'today')}
      </p>
      {detail && <strong>{ui('Incident description')}</strong>}
      {r.description}
      <Note tone="warning" title={r.category === 'Delivery' ? 'Reported pattern' : 'High concern'}>
        Community-reported information. No independent verification.
      </Note>
      {detail && (
        <>
          <Note title="Redacted evidence preview">Sender [redacted] · {r.title}</Note>
          <strong>{ui('Warning indicators')}</strong>
          {r.indicators}
          <Note title="Protective actions" tone="good">
            Do not share codes or send money. Verify the request through a known official channel.
          </Note>
        </>
      )}
      <Row>
        {!detail && (
          <Go primary to={'/community/details/' + r.id}>
            View details
          </Go>
        )}
        {action('Helpful', r.helpful)}
        {action('Encountered this too', r.seen)}
        {action('Flag report')}
        {flag && (
          <Dialog
            copy={{
              title: 'Flag content',
              description: 'Select a reason for this local demo flag. No report will be sent.',
              detail: (
                <Pick
                  label="Reason"
                  options={['Personal information', 'Misleading content', 'Harassment', 'Spam']}
                  value={reason}
                  set={setReason}
                />
              ),
              confirm: 'Submit flag',
              cancel: 'Cancel',
            }}
            onCancel={() => ask(false)}
            onConfirm={() => {
              update({
                reactions: [...reactions, r.id + 'Flag report'],
                flags: { ...flags, [r.id]: reason },
              });
              ask(false);
            }}
          />
        )}
      </Row>
    </Panel>
  );
}
function Feed({ trends = false }: { trends?: boolean }) {
  const { reactions } = useMember();
  const [f, set] = useState({ ...initial, range: trends ? ranges[0] : initial.range }),
    [advanced, open] = useState(false),
    [page, go] = useState(1);
  const items = filter(f, reactions);
  function change(p: Partial<typeof initial>) {
    set({ ...f, ...p });
    go(1);
  }
  const category = (
    <Pick
      label="Category"
      value={f.category}
      options={types}
      set={(category) => change({ category })}
    />
  );
  if (trends) {
    const points = types
      .slice(1)
      .map((label) => ({ label, value: items.filter((r) => r.category === label).length }))
      .filter((p) => p.value)
      .sort((a, b) => b.value - a.value);
    return (
      <>
        <Heading
          code="06.8"
          title="Trending scams"
          description="Explore patterns in illustrative community submissions."
        />
        <Row>
          {ranges.map((range) => (
            <Button
              key={range}
              appearance={range === f.range ? 'primary' : 'secondary'}
              onClick={() => change({ range })}
            >
              {range}
            </Button>
          ))}
          {category}
          <Go to="/community/feed">Explore community</Go>
        </Row>
        <Panel title="Most reported categories">
          <p>
            {items.length} example reports · {f.range}
          </p>
          {points.length
            ? points.map((p) => (
                <div key={p.label}>
                  <strong>
                    {p.label} · {p.value}
                  </strong>
                  <progress
                    className="member-volume"
                    aria-label={p.label}
                    value={p.value}
                    max={points[0].value}
                  />
                </div>
              ))
            : 'No reports for these filters.'}
        </Panel>
        <Panel title="Emerging patterns and platforms">
          {[...new Set(items.map((r) => r.platform))].join(' · ')}
          <p>{items[0]?.description}</p>
          <Note title="Safety recommendation" tone="good">
            Verify requests independently before sharing information.
          </Note>
        </Panel>
        <Note title="Data limitations" tone="warning">
          Illustrative community counts only. These do not measure fraud prevalence or represent a
          population.
        </Note>
        <Go to="/community">Community overview</Go>
      </>
    );
  }
  return (
    <>
      <Heading
        code={advanced ? '06.10' : '06.6'}
        title={advanced ? 'Find community reports' : 'Community scam feed'}
        description="Explore fictional, anonymized community reports."
      />
      <Panel title="Find community reports">
        <Search
          placeholder="Search titles or scam patterns"
          value={f.search}
          set={(search) => change({ search })}
        />
        <Row>
          <Button
            appearance={f.sort === 'Latest' ? 'primary' : 'secondary'}
            onClick={() => change({ sort: 'Latest' })}
          >
            Recent
          </Button>
          <Button
            appearance={f.sort === 'Trending' ? 'primary' : 'secondary'}
            onClick={() => change({ sort: 'Trending' })}
          >
            Trending
          </Button>
          <Button appearance="secondary" aria-expanded={advanced} onClick={() => open(!advanced)}>
            Advanced filters
          </Button>
        </Row>
        {advanced && (
          <>
            <div className="scan-pair">
              {category}
              <Pick
                label="Platform"
                options={[initial.platform, ...platforms]}
                value={f.platform}
                set={(platform) => change({ platform })}
              />
              <Pick
                label="Date range"
                options={ranges}
                value={f.range}
                set={(range) => change({ range })}
              />
              <Pick
                label="Sort by"
                options={['Latest', 'Most helpful', 'Most encountered', 'Trending']}
                value={f.sort}
                set={(sort) => change({ sort })}
              />
            </div>
            <Row>
              <Button onClick={() => open(false)}>Apply filters</Button>
              <Button appearance="outline" onClick={() => change(initial)}>
                Reset filters
              </Button>
            </Row>
          </>
        )}
        {<p>{[f.category, f.platform, f.range, f.sort].join(' · ')}</p>}
      </Panel>
      {items.slice((page - 1) * 3, page * 3).map((r) => (
        <Card item={r} key={r.id} />
      ))}
      {items.length ? (
        <Pagination
          total={items.length}
          page={page}
          pageSize={3}
          noun="reports"
          onPage={(n) => {
            go(n);
            document.querySelector('.sl-area')?.scrollTo?.(0, 0);
          }}
        />
      ) : (
        <SharedState
          state={{
            kind: 'Empty',
            tone: 'brand',
            title: 'No matching reports',
            description: 'Try another keyword or reset filters.',
            action: 'Reset filters',
          }}
          onAction={() => change(initial)}
        />
      )}
      <Row>
        <Go to="/community">Community overview</Go>
        <Go to="/community/guidelines">Community guidelines</Go>
      </Row>
    </>
  );
}
export function Community({ root, view, id }: { root: string; view: string; id: string }) {
  const { reports, reactions } = useMember();
  const rows = filter(initial, reactions);
  const missing = <Unavailable title="Report unavailable" to="/community" />;
  if (root === 'report') return id ? missing : <Reporting view={view} />;
  if (view === 'details') {
    const r = rows.find((x) => x.id === id);
    if (!r) return missing;
    const similar = rows.find((x) => x.id !== id && x.category === r.category);
    return (
      <>
        <Heading
          code="06.7"
          title="Community report details"
          description="Learn about a reported pattern and protective actions."
        />
        <Card item={r} detail />
        <Panel title="Similar reports">
          {similar ? (
            <Go link to={'/community/details/' + similar.id}>
              {similar.title}
            </Go>
          ) : (
            <Go to="/community/feed">Explore reports</Go>
          )}
        </Panel>
        <Row>
          <Go primary to="/scan">
            Scan similar content
          </Go>
          <Copy
            label="Share safety advisory"
            text={
              r.category +
              ' awareness · Verify unexpected requests independently. Fictional training example.'
            }
          />
          <Go to="/community/feed">Back to community</Go>
        </Row>
      </>
    );
  }
  if (id) return missing;
  if (view === 'mine') return <Tracking />;
  if (view === 'feed' || view === 'trends') return <Feed trends={view === 'trends'} />;
  if (view === 'guidelines')
    return (
      <>
        <Heading
          code="06.11"
          title="Community guidelines"
          description="Report responsibly and protect personal information."
        />
        <Panel title="Report responsibly">
          Describe your own experience accurately. Avoid unsupported accusations.
        </Panel>
        <Panel title="Protect personal information">
          Remove names, phone numbers, addresses, passwords, OTPs and financial credentials.
        </Panel>
        <Panel title="Prohibited content">
          No harassment, doxxing, threats, spam or malicious links.
        </Panel>
        <Panel title="Moderation">
          Real moderation would require a service. Approval would not establish fraud.
        </Panel>
        <Official />
        <Row>
          <Go to="/report" primary>
            Report a scam
          </Go>
          <Go to="/community">Back to community</Go>
        </Row>
      </>
    );
  if (view) return missing;
  return (
    <>
      <Heading
        code="06.1"
        title="Reporting & community"
        description="Discover reported patterns and help others stay informed."
      />
      <Stats
        items={{
          'Community reports': rows.length,
          'This week': filter({ ...initial, range: ranges[0] }).length,
          Published: rows.length,
          'My reports': reports.filter((r) => r.status !== 'Withdrawn').length,
        }}
      />
      <Note title="Encountered something suspicious?">
        {ui(
          'Practice reporting a fictional incident. Nothing is published or sent to authorities.',
        )}
      </Note>
      <Row>
        <Go primary to="/report">
          Report a scam
        </Go>
        <Go to="/community/feed">Explore community</Go>
        <Go to="/community/mine">My reports</Go>
        <Go to="/community/trends">Trending insights</Go>
      </Row>
      <Row>
        <Go link to="/community/guidelines">
          Community guidelines &amp; reporting safety
        </Go>
      </Row>
      <section aria-label="Recent community reports" className="member-recent member-stack">
        {rows.slice(0, 3).map((r) => (
          <Card item={r} key={r.id} />
        ))}
      </section>
      <Note tone="good" title="Your privacy matters">
        {ui('Private submissions and evidence stay separate from this fictional feed.')}
      </Note>
    </>
  );
}
