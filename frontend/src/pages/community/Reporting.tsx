import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField, TextArea, DateField, Radio, Checkbox } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { DataTable } from '../../components/ui/tables/DataTable';
import { Illustration } from '../../components/shared/brand/Illustration';
import { useScans } from '../../features/scans/repository';
import { day, validate } from '../../features/scans/analysis';
import {
  Heading,
  Panel,
  Button,
  Row,
  Note,
  Go,
  Pick,
  Attachment,
  Stats,
  Unavailable,
  Official,
} from '../member/Shared';
import { useMember } from '../member/useMember';
import { categories, platforms, blank, sensitive, type Draft, type Report } from '../member/model';
import { feed } from './feed';
function issue(d: Draft, today: string) {
  if (!d.category || !d.title.trim() || !d.description.trim() || !d.date || d.date > today)
    return 'Choose a category, enter a title and description and select a date through today.';
  if (d.url && validate({ kind: 'URL', text: d.url }))
    return 'Enter a complete HTTP or HTTPS address without credentials.';
  if (
    sensitive([d.title, d.description, d.content, d.url, d.file?.name].join(' ')) ||
    /[?#]/.test(d.url)
  )
    return 'Sensitive information detected. Remove codes, identifiers, query strings and private details.';
  return '';
}
function Summary({ d }: { d: Draft }) {
  return (
    <Panel title="Private report summary">
      <strong>
        {d.category} · {d.title}
      </strong>
      <p>
        {d.date} · {d.platform} · Loss: {d.loss || 'Not specified'}
      </p>
      <div className="member-text">{d.description}</div>
      <p>Evidence · {d.file ? d.file.name + ' — review before submission' : 'None attached'}</p>
    </Panel>
  );
}
export function Reporting({ view }: { view: string }) {
  const { reports, draft: d, update, nextReport, selectedReport } = useMember();
  const { rows } = useScans();
  const nav = useNavigate();
  const [today] = useState(() => day(Date.now()));
  const [error, set] = useState(''),
    [consent, check] = useState(false),
    [cancel, ask] = useState(false);
  function change(p: Partial<Draft>) {
    update({ draft: { ...d, ...p } });
    set('');
    check(false);
  }
  const last = reports.find((r) => r.id === selectedReport);
  if (view === 'success' && last)
    return (
      <>
        <Heading
          code="06.5"
          title="Report submitted"
          description="Demo confirmation · Nothing was sent to a moderator or authority."
        />
        <Panel title="Report saved locally">
          <Row>
            <Illustration name="ReportSuccess" alt="" />
            <div>
              <strong>Report ID · {last.id}</strong>
              <p>{last.status} · Simulated moderation only</p>
            </div>
          </Row>
        </Panel>
        <Note title="What happens next">
          Track the simulated status in My reports. No moderator will review this demo and nothing
          will appear in the community feed.
        </Note>
        <Row>
          <Go primary to="/community/mine">
            Track my report
          </Go>
          <Go to="/community/feed">Explore community</Go>
          <Go to="/dashboard">Return to dashboard</Go>
        </Row>
        <Official />
      </>
    );
  if (view === 'scan')
    return (
      <>
        <Heading
          code="06.2"
          title="Report from previous scan"
          description="Only the scanner category is carried over. Describe the incident without personal details."
        />
        <Panel>
          {rows.length
            ? rows.map((r) => (
                <Button
                  appearance="outline"
                  key={r.id}
                  onClick={() => {
                    change({
                      category:
                        categories[r.input.kind === 'Email' ? 1 : r.input.kind === 'URL' ? 2 : 0],
                    });
                    nav('/report/form');
                  }}
                >
                  {r.id} · {r.input.kind}
                </Button>
              ))
            : 'No saved scans.'}
        </Panel>
        <Go to="/report">Back</Go>
      </>
    );
  const review = view === 'review';
  if (view && (!['form', 'review'].includes(view) || !d.category || (review && issue(d, today))))
    return <Unavailable title="Complete your report first" to="/report" />;
  const duplicate = [...reports, ...feed].find(
    (r) => r.id !== d.editId && r.title.toLowerCase() === d.title.trim().toLowerCase(),
  );
  function submit() {
    const problem = issue(d, today);
    if (problem || !consent) return set(problem || 'Confirm that you reviewed your content.');
    if (!navigator.onLine)
      return set('Submission failed. Your local draft is retained. Reconnect and retry.');
    const id = d.editId || 'SR-' + nextReport;
    const record = { ...d, id, status: 'Under review' };
    update(
      {
        reports: [record, ...reports.filter((r) => r.id !== id)],
        draft: blank,
        selectedReport: id,
        nextReport: nextReport + 1,
      },
      { channel: 2, title: 'Demo report received', description: id + ' · Local tracking only.' },
    );
    nav('/report/success', { replace: true });
  }
  return (
    <>
      {!view ? (
        <>
          <Heading
            code="06.2"
            title="Report a scam"
            description="Step 1 of 3 · Choose a category. Demo only, not an official complaint."
          />
          <div className="scan-pair">
            {categories.map((category) => (
              <div key={category} className="sd-surface member-option">
                <Radio
                  name="category"
                  label={category}
                  checked={d.category === category}
                  onChange={() => change({ category })}
                />
              </div>
            ))}
          </div>
          <Row>
            <Button disabled={!d.category} onClick={() => nav('/report/form')}>
              Continue
            </Button>
            <Go to="/report/scan">Report from previous scan</Go>
            <Go to="/community">Back to overview</Go>
          </Row>
        </>
      ) : review ? (
        <>
          <Heading
            code="06.4"
            title="Review your report"
            description="Step 3 of 3 · Check privacy and publication consent."
          />
          <Summary d={d} />
          <div className="scan-pair">
            <Panel title="Private preview">
              <div className="member-text">{d.content || d.description}</div>
              {d.url}
            </Panel>
            <Panel title="Public preview">
              {d.publish
                ? d.category + ' · A fictional incident was reported. All private details omitted.'
                : 'Private only · No publication requested.'}
            </Panel>
          </div>
          {duplicate && (
            <Note title="Possible duplicate report" tone="warning">
              Similar title · {duplicate.title}{' '}
              <Go
                link
                to={
                  duplicate.id.startsWith('SR-')
                    ? '/community/mine'
                    : '/community/details/' + duplicate.id
                }
              >
                View similar report
              </Go>
            </Note>
          )}
          <Panel title="Privacy and consent">
            <Radio
              name="visibility"
              label="Submit privately for moderation"
              checked={!d.publish}
              onChange={() => change({ publish: false })}
            />
            <Radio
              name="visibility"
              label="Allow anonymized community publication"
              checked={d.publish}
              onChange={() => change({ publish: true })}
            />
            <Checkbox
              label="I reviewed the content and removed sensitive information."
              checked={consent}
              onChange={(e) => check(e.target.checked)}
            />
            <Note title="Publication is optional" tone="warning">
              This demo records your choice only. Local checks cannot guarantee redaction or
              anonymity. Review your files manually.
            </Note>
          </Panel>
          <Row>
            <Button onClick={submit}>{error.includes('failed') ? 'Retry' : 'Submit report'}</Button>
            <Go to="/report/form">Back to edit</Go>
          </Row>
        </>
      ) : (
        <>
          <Heading
            code="06.3"
            title="Describe the incident"
            description="Step 2 of 3 · Add relevant information and optional evidence. Use fictional examples only."
          />
          <Panel title="Incident information">
            <Pick
              label="Category"
              options={categories}
              value={d.category}
              set={(category) => change({ category })}
            />
            <TextField
              label="Report title"
              required
              maxLength={120}
              value={d.title}
              onChange={(e) => change({ title: e.target.value })}
            />
            <TextArea
              label="Incident description"
              required
              maxLength={2000}
              value={d.description}
              onChange={(e) => change({ description: e.target.value })}
            />
            <div className="scan-pair">
              <DateField
                required
                label="Incident date"
                max={today}
                value={d.date}
                onChange={(e) => change({ date: e.target.value })}
              />
              <Pick
                label="Platform"
                options={platforms}
                value={d.platform}
                set={(platform) => change({ platform })}
              />
            </div>
            <TextArea
              size="compact"
              label="Suspicious content (optional)"
              placeholder="Paste message or email text"
              maxLength={2000}
              value={d.content}
              onChange={(e) => change({ content: e.target.value })}
            />
            <TextField
              label="Suspicious URL (optional)"
              placeholder="Enter URL as text"
              value={d.url}
              onChange={(e) => change({ url: e.target.value })}
            />
            <Pick
              label="Financial loss (optional)"
              options={['Not specified', 'Yes', 'No', 'Unsure']}
              value={d.loss || 'Not specified'}
              set={(loss) => change({ loss })}
            />
          </Panel>
          <Panel title="Evidence upload">
            <Attachment
              pdf
              label="Upload screenshot or evidence"
              file={d.file}
              set={(file) => change({ file })}
            />
          </Panel>
          <Note title="Protect sensitive information" tone="warning">
            Never include passwords, OTPs, full payment credentials or personal details. Files stay
            in this session.
          </Note>
          <Row>
            <Button
              onClick={() => {
                const error = issue(d, today);
                if (error) set(error);
                else nav('/report/review');
              }}
            >
              Review report
            </Button>
            <Go to="/community/mine">Save draft</Go>
            <Go to="/report">Back</Go>
          </Row>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {d.category && (
        <Row>
          <Button appearance="link" onClick={() => ask(true)}>
            Cancel report
          </Button>
        </Row>
      )}
      {cancel && (
        <Dialog
          copy={{
            title: 'Discard local draft?',
            description: 'This removes the draft and attachment from this session.',
            cancel: 'Keep editing',
            confirm: 'Discard draft',
            destructive: true,
          }}
          onCancel={() => ask(false)}
          onConfirm={() => {
            update({ draft: blank });
            nav('/community');
          }}
        />
      )}
    </>
  );
}
export function Tracking() {
  const { reports, draft, update } = useMember();
  const nav = useNavigate();
  const [detail, view] = useState<Report>(),
    [withdraw, ask] = useState<Report>();
  const count = (status: string) => reports.filter((r) => r.status === status).length;
  return (
    <>
      <Heading
        code={reports.length ? '06.9' : '06.9A'}
        title="My reports"
        description="Track submissions, drafts and simulated moderation updates."
      />
      {reports.length > 0 && (
        <Stats
          items={{
            Submitted: reports.length - count('Withdrawn'),
            'Under review': count('Under review'),
            Published: count('Published'),
            'Changes required': count('Changes required'),
          }}
        />
      )}
      <Row>
        <Go primary to="/report">
          {draft.category ? 'Resume draft' : 'New report'}
        </Go>
        <Go to="/community">Community overview</Go>
        <Go to="/community/feed">Explore community</Go>
      </Row>
      {draft.category && (
        <Panel title="Drafts">
          <Go link to="/report/form">
            <span>{draft.title || draft.category}</span>
          </Go>
        </Panel>
      )}
      {reports.length ? (
        <Panel title="Report history">
          <DataTable
            label="Report history"
            rows={reports}
            noun="reports"
            pageSize={4}
            columns={[
              { key: 'id', header: 'Report', cell: (r) => r.id },
              {
                key: 'title',
                header: 'Title',
                cell: (r) => <span className="scan-excerpt">{r.title}</span>,
              },
              { key: 'date', header: 'Incident', cell: (r) => r.date },
              { key: 'status', header: 'Demo status', cell: (r) => r.status },
              {
                key: 'actions',
                header: 'Actions',
                cell: (r) => (
                  <Row>
                    <Button size="small" appearance="link" onClick={() => view(r)}>
                      View
                    </Button>
                    {r.status === 'Changes required' ? (
                      <Button
                        size="small"
                        disabled={!!draft.category}
                        onClick={() => {
                          update({ draft: { ...r, editId: r.id } });
                          nav('/report/form');
                        }}
                      >
                        Edit
                      </Button>
                    ) : (
                      r.status !== 'Withdrawn' && (
                        <Button size="small" appearance="link" onClick={() => ask(r)}>
                          Withdraw
                        </Button>
                      )
                    )}
                  </Row>
                ),
              },
            ]}
          />
        </Panel>
      ) : (
        <Panel title="No reports submitted yet">
          Your private reports will appear here.<Go to="/report">Submit your first report</Go>
          <Note title="Your identity stays private" tone="good">
            This demo keeps reports in memory and never publishes your content.
          </Note>
        </Panel>
      )}
      {detail && (
        <>
          <Summary d={detail} />
          <Button appearance="outline" onClick={() => view(undefined)}>
            Close details
          </Button>
        </>
      )}
      {withdraw && (
        <Dialog
          copy={{
            title: 'Withdraw ' + withdraw.id + '?',
            description: 'Change this local demo status only.',
            confirm: 'Withdraw report',
            cancel: 'Cancel',
          }}
          onCancel={() => ask(undefined)}
          onConfirm={() => {
            update({
              reports: reports.map((r) =>
                r.id === withdraw.id ? { ...r, status: 'Withdrawn', file: undefined } : r,
              ),
            });
            ask(undefined);
            view(undefined);
          }}
        />
      )}
    </>
  );
}
