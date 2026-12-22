import { options } from '../features/scans/scanOptions';
import { languages, languageNames } from '../locales/languages';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ApiError } from '../services/http';
import { ui } from '../locales/ui';
import { useSession } from '../context/session';
import { useScans } from '../features/scans/repository';
import { kinds, type Kind, liveUploadBytes, validate } from '../features/scans/analysis';
import { printText } from '../features/scans/report';
import { Checkbox } from '../components/ui/forms';
import {
  RiskScore,
  RiskProgressBar,
  RiskBadge,
  EvidenceHighlight,
} from '../components/shared/risk/Indicators';
import { Dashboard } from '../features/scans/Dashboard';
import { DataTable } from '../components/ui/tables/DataTable';
import { Icon } from '../components/shared/brand/Icon';
import { Metrics, Choices, NewScan, Rating, Hint } from '../features/scans/Common';
import { PageHeader } from '../components/ui/layout/Layout';
import { Button, Row, Go, Panel, Copy } from '../pages/member/Shared';
import { Resource, Task, Field, Pager } from './Controls';
import {
  id,
  num,
  change,
  page,
  notices,
  download,
  exportHistory,
  get,
  type Query,
  str,
} from '../services/live';
import {
  summary,
  retained,
  ocr,
  extractScreenshot,
  analyseLive,
  assessments,
  type Result,
} from '../services/analysis';
import type { ScanRequest, Language } from '../services/contracts';
const dashboard = z.object({
  total: num,
  risks: z.object({ Low: num, Moderate: num, High: num, Critical: num, Unknown: num }),
  activity: z.array(z.object({ date: str, count: num })),
  recent: summary.array(),
});
const records = page(summary);
const comparison = summary.extend({ signals: str.array() }).array();

function Overview() {
  return (
    <Resource path="dashboard" schema={dashboard}>
      {(stats) => <Dashboard stats={stats} />}
    </Resource>
  );
}
function Editor({ kind, choose }: { kind: Kind; choose: () => void }) {
  const { patch, member } = useScans();
  const { server } = useSession();
  const nav = useNavigate();
  const { i18n } = useTranslation();
  const [extraction, set] = useState<z.infer<typeof ocr>>();
  const [validation, show] = useState('');
  const [eligible, allowScoring] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void get(
      'scans/ai-eligibility',
      z.object({ eligible: z.boolean() }),
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) allowScoring(result.eligible);
      })
      .catch(() => {
        /* Never opt in when eligibility cannot be established. */
      });
    return () => controller.abort();
  }, []);
  const preference = member.preferences.language;
  const language = languages.find((code) => languageNames[code] === preference) ?? i18n.language;
  return (
    <>
      <header className="member-heading scan-banner" data-kind={kind}>
        <Row spread>
          <Row>
            <Icon name={options[kind][0]} size={24} />
            <h1 className="ss-type-display-small">
              {ui(kind)} · {ui('New scan')}
            </h1>
          </Row>
          <Button appearance="link" onClick={choose}>
            Change type
          </Button>
        </Row>
        <p>
          {ui(
            kind === 'Screenshot'
              ? 'Upload a clear screenshot with readable text. Crop unnecessary areas and avoid very long or blurry images.'
              : options[kind][1],
          )}
        </p>
      </header>
      <Hint title="Privacy">
        Remove personal information before sending content to the server. Only summaries can be
        retained. Enhanced analysis may use external AI services with your consent for this scan. A
        low score does not prove safety.
      </Hint>
      {kind === 'Screenshot' && (
        <Panel title="Screenshot">
          <Task
            title="Extract text"
            cancel
            submit={async (v, signal) => {
              const file = v.file as unknown as File;
              set(undefined);
              if (!file?.size || !['image/png', 'image/jpeg'].includes(file.type))
                return 'Choose a readable PNG or JPEG image.';
              if (file.size > liveUploadBytes)
                return 'Image too large. Crop to 4 MiB or less, 8 megapixels or less and at most 5,000 pixels per side.';
              const data = new FormData();
              data.set('file', file, file.type === 'image/png' ? 'scan.png' : 'scan.jpg');
              data.set('consent', 'true');
              data.set('language', v.language);
              const result = await extractScreenshot(data, signal);
              if (signal.aborted) return false;
              if (typeof result === 'string') return result;
              set(result);
              return (
                ui(result.status === 'complete' ? 'Completed' : 'Partial') +
                ' · ' +
                ui('OCR confidence: {{value}}%. Review and correct the text below.', {
                  value: result.confidence,
                })
              );
            }}
          >
            <Field
              name="file"
              type="file"
              label="PNG or JPEG · up to 4 MiB"
              accept="image/png,image/jpeg"
            />
            <Field
              name="language"
              label="Image language"
              options={languages}
              defaultValue={language}
            />
            <label>
              <input type="checkbox" required />{' '}
              {ui('Upload this image for server OCR. Images are processed transiently.')}
            </label>
          </Task>
        </Panel>
      )}
      <Panel title="Review content">
        <Task
          title="Analyze"
          cancel
          submit={async (v, signal) => {
            const text = v.text;
            const input: ScanRequest =
              kind === 'Email'
                ? { kind, text, sender: v.sender, subject: v.subject }
                : kind === 'Screenshot'
                  ? {
                      kind,
                      text,
                      reviewed: true,
                      ...(extraction?.text === text &&
                      Number(extraction.attachmentId.split('.')[0]) > Date.now()
                        ? { attachmentId: extraction.attachmentId }
                        : {}),
                    }
                  : { kind, text };
            const error = validate(input);
            show(error);
            if (error) return false;
            const result = await analyseLive(
              input,
              v.language as Language,
              false,
              signal,
              v.reputation === 'on',
              eligible && v.scoring === 'on',
            ).catch((error) => {
              if (
                error instanceof ApiError &&
                ['server', 'timeout', 'network', 'invalidResponse'].includes(error.code)
              ) {
                show('Analysis is unavailable. Check your connection and try again.');
                return;
              }
              throw error;
            });
            if (!result) return false;
            if (!signal.aborted) {
              patch({ liveResult: result, draft: undefined });
              nav('/results');
              void server?.refresh().catch(() => {});
            }
          }}
        >
          {kind === 'Email' && (
            <>
              <Field name="sender" type="email" label="Sender" maxLength={254} />
              <Field name="subject" label="Subject" maxLength={200} />
            </>
          )}
          <Field
            key={extraction?.attachmentId ?? kind}
            name="text"
            label={kind === 'Screenshot' ? 'Reviewed text' : kind}
            multiline={kind !== 'URL'}
            maxLength={5000}
            defaultValue={extraction?.text}
          />
          <label>
            <input
              key={extraction?.attachmentId ?? kind}
              type="checkbox"
              name="confirmed"
              required
            />{' '}
            {ui(
              {
                Message: 'I confirm that the message entered above is correct.',
                Email: 'I confirm that the information entered above is correct.',
                Screenshot: 'I confirm that the extracted text is correct.',
                URL: 'I confirm that the URL entered above is correct.',
              }[kind],
            )}
          </label>
          {eligible && (
            <label>
              <input key={extraction?.attachmentId ?? kind} type="checkbox" name="scoring" />{' '}
              {ui('Allow enhanced analysis using services.')}
            </label>
          )}
          {kind === 'URL' && (
            <label>
              <input type="checkbox" name="reputation" />{' '}
              {ui('Allow external domain reputation checks.')}
            </label>
          )}
          <Field
            name="language"
            options={languages}
            label="Analysis language"
            defaultValue={language}
          />
          <Row>
            <p>
              {ui('Summary retention')} ·{' '}
              {ui(member.preferences.history ? member.preferences.retention : 'Off')}
            </p>
            <Go link to="/settings">
              Settings
            </Go>
          </Row>
          {validation && <p role="alert">{ui(validation)}</p>}
        </Task>
      </Panel>
    </>
  );
}
function Scanner() {
  const { draft, member, patch } = useScans();
  const [initial] = useState(() => kinds.find((k) => k === member.preferences.scanner));
  const [choose, toggle] = useState(false);
  const kind = draft?.kind ?? (!choose ? initial : undefined);
  return kind ? (
    <>
      <Editor
        key={kind}
        kind={kind}
        choose={() => {
          toggle(true);
          patch({ draft: undefined });
        }}
      />
    </>
  ) : (
    <>
      <header className="member-heading">
        <PageHeader heading="h1" title="New scan" description={ui('Choose what to scan')} />
      </header>
      <Choices />
      <Hint title="Privacy">
        Remove personal information before sending content to the server. Only summaries can be
        retained. Enhanced analysis may use external AI services with your consent for this scan. A
        low score does not prove safety.
      </Hint>
    </>
  );
}
function treatment(r: Result) {
  return r.severity === 'Low' || r.severity === 'Unknown' ? 'Neutral' : r.severity;
}
function guidance(status: string) {
  switch (status) {
    case 'assisted':
      return 'AI helped prioritize the warning indicators. Only the detection rules determine your score.';
    case 'not_requested':
      return 'This assessment uses detection rules only. AI assistance was not requested.';
    case 'no_evidence':
      return 'No matching indicators were available for AI review. Other risks may still exist.';
    default:
      return 'AI assistance was unavailable. Your score and guidance come from the detection rules.';
  }
}
function SafetyPlan({ plan }: { plan: string[] }) {
  const [checked, set] = useState<string[]>([]);
  return (
    <Panel title="Safety plan">
      <p>
        {ui('Immediate actions')} · {checked.length} / {plan.length}
      </p>
      {plan.map((step, i) => (
        <div key={step} className="scan-line">
          <Checkbox
            label={String(i + 1).padStart(2, '0') + '  ' + step}
            checked={checked.includes(step)}
            onChange={(e) =>
              set(e.target.checked ? [...checked, step] : checked.filter((s) => s !== step))
            }
          />
        </div>
      ))}
      <p>{ui('Checklist changes last only while this page is open.')}</p>
    </Panel>
  );
}
function Highlight({ result: r }: { result: Result }) {
  const pieces: ReactNode[] = [];
  let cursor = 0;
  for (const h of [...r.highlights].sort((a, b) => a.start - b.start)) {
    if (h.end <= cursor) continue;
    pieces.push(
      r.raw.slice(cursor, Math.max(cursor, h.start)),
      <EvidenceHighlight
        key={h.evidenceIndex}
        treatment={treatment(r)}
        text={r.raw.slice(Math.max(cursor, h.start), h.end)}
      />,
    );
    cursor = h.end;
  }
  return (
    <p dir="auto" className="scan-original">
      {pieces}
      {r.raw.slice(cursor)}
    </p>
  );
}
function printSummaries(
  rows: (Pick<z.infer<typeof summary>, 'kind' | 'status' | 'severity' | 'score' | 'date'> & {
    plan?: string[];
    signals?: string;
  })[],
) {
  printText(
    'ScamShield',
    'ScamShield · Verify independently. A low score does not prove safety.\n\n' +
      rows
        .map((r) =>
          [
            new Date(r.date).toLocaleString(),
            ui(r.kind) + ' · ' + ui(r.status),
            ui(r.severity) + ' · ' + (r.score ?? 'N/A'),
            r.signals,
            ...(r.plan ?? []),
          ]
            .filter(Boolean)
            .join('\n'),
        )
        .join('\n\n'),
  );
}
function Details({ r }: { r: Result | z.infer<typeof retained> }) {
  const reputation = 'raw' in r ? r.reputation : undefined;
  const saved = !('raw' in r) || r.persisted;
  const share = {
    kind: r.kind,
    severity: r.severity,
    score: r.score,
    status: r.status,
    plan: r.plan,
  };
  return (
    <>
      <header className="member-heading scan-banner" data-kind={r.kind}>
        <PageHeader
          heading="h1"
          title="Analysis results"
          description={ui(r.kind) + ' · ' + ui(r.status)}
          actions={<NewScan />}
        />
      </header>
      <Panel title="Risk assessment">
        <Row>
          <RiskScore score={r.score} inline size="Large" />
          <RiskBadge severity={r.severity} label={ui(r.severity + ' risk')} />
          <span>
            {ui(
              r.score === null
                ? 'No reliable score available.'
                : 'Risk scores are warning indicators, not probabilities of fraud.',
            )}
          </span>
        </Row>
        <RiskProgressBar embedded score={r.score} />
        {'raw' in r && (
          <>
            <p lang={r.language}>{r.explanation}</p>
            {r.ai.status === 'scored' && r.ai.classification ? (
              <p>
                {ui('AI assessment')} · {ui(assessments[r.ai.classification])} · {r.ai.modelScore}
                /100 {reputation === 'listed' && ui('A domain reputation match also applies.')}
              </p>
            ) : r.ai.status === 'scoring_fallback' ? (
              <p>{ui('AI could not score this scan. Local rules were used.')}</p>
            ) : (
              reputation !== 'listed' && <p>{ui(guidance(r.ai.status))}</p>
            )}
          </>
        )}
        {(r.kind === 'URL' || r.status === 'Partial') &&
          (reputation === 'listed' ? (
            <div>
              <strong>{ui('This domain may be dangerous. No link was opened.')}</strong>{' '}
              <a
                className="underline"
                href="https://developers.google.com/safe-browsing/v4/advisory"
                rel="noreferrer"
                target="_blank"
              >
                Advisory provided by Google
              </a>
              {' · '}
              <a
                className="underline"
                href="https://developers.google.com/search/docs/monitor-debug/security/malware"
                rel="noreferrer"
                target="_blank"
              >
                {ui('Malware')}
              </a>
              {' · '}
              <a
                className="underline"
                href="https://developers.google.com/search/docs/monitor-debug/security/social-engineering"
                rel="noreferrer"
                target="_blank"
              >
                {ui('Social engineering')}
              </a>
            </div>
          ) : (
            <strong>
              {ui(
                reputation === 'no_match'
                  ? 'No known threat found for the domain root. Other paths are unchecked. This does not prove safety.'
                  : reputation === 'unavailable'
                    ? 'URL reputation unavailable. No link was opened.'
                    : 'Partial analysis. URL reputation unknown. No link was opened.',
              )}
            </strong>
          ))}
      </Panel>
      {'raw' in r ? (
        <div className="scan-pair">
          <Panel
            title={
              r.kind === 'Screenshot'
                ? 'Reviewed screenshot text'
                : 'Submitted ' + (r.kind === 'URL' ? 'URL' : r.kind.toLowerCase())
            }
          >
            <Highlight result={r} />
            {r.kind === 'Email' && <p>{ui('Sender identity has not been verified.')}</p>}
            <p>{ui('Each pattern counts once, capped at 100 points.')}</p>
          </Panel>
          <Panel title="Detected warning indicators">
            {r.evidence.map((e, i) => (
              <div className="scan-line" key={e.label}>
                <Row spread>
                  <strong>{ui(e.label)}</strong>
                  <EvidenceHighlight treatment={treatment(r)} text={e.match} />
                  <strong>+{e.points}</strong>
                </Row>
                {r.ai.status === 'assisted' && r.ai.priorityEvidence === i && (
                  <strong>{ui('AI suggested reviewing this first')}</strong>
                )}
                <p>
                  {ui(
                    reputation === 'listed' && e.label === 'Web address'
                      ? 'Domain reputation match. The score is at least 80.'
                      : e.reason,
                  )}
                </p>
              </div>
            ))}
            {!r.evidence.length && (
              <p>
                {ui(
                  r.score === null
                    ? 'Insufficient context. Retry with more information.'
                    : 'No significant suspicious indicators were identified. Always verify the sender before sharing personal information or making payments.',
                )}
              </p>
            )}
            {r.structure.map((s) => (
              <p key={s.code}>{ui(s.reason)}</p>
            ))}
            {r.supplemental?.hits.map((s, i) => (
              <p key={i}>Additional rule · {s.label} (+0)</p>
            ))}
          </Panel>
        </div>
      ) : (
        <Panel title="Detected warning indicators">
          <p>Retained summary only. Original content is unavailable.</p>
          {r.signals.map((s) => (
            <strong key={s}>{ui(s)}</strong>
          ))}
        </Panel>
      )}
      <SafetyPlan key={r.id} plan={r.plan} />
      <Panel title="Save / export">
        <Row>
          <Task
            title="Print / Save as PDF"
            submit={async () => {
              printSummaries([{ ...share, date: r.date }]);
              return 'Print requested';
            }}
          />
          <Copy label="Copy summary" text={JSON.stringify(share)} />
          <Button appearance="outline" onClick={() => download('summary.json', share)}>
            Export summary
          </Button>
          <Go to={saved ? '/report?scan=' + r.id : '/report'}>Report a scam</Go>
        </Row>
      </Panel>
      {saved ? (
        <Panel title="Feedback">
          <Task title="Submit feedback" submit={(v) => change('scans/' + r.id + '/feedback', v)}>
            <Field name="choice" label="Feedback" options={['helpful', 'inaccurate', 'unclear']} />
          </Task>
        </Panel>
      ) : (
        <Hint title="Session only">
          This result is temporary. Enable summary retention before scanning for history and
          feedback.
        </Hint>
      )}
    </>
  );
}
function Results() {
  const [params] = useSearchParams(),
    { liveResult } = useScans();
  const key = id.safeParse(params.get('id'));
  return key.success ? (
    <Resource path={'scans/' + key.data} schema={retained}>
      {(r) => <Details r={r} />}
    </Resource>
  ) : liveResult ? (
    <Details r={liveResult} />
  ) : (
    <Panel title="No results available">
      <Go to="/history">View history</Go>
      <NewScan />
    </Panel>
  );
}
function History() {
  const [revision, refresh] = useState(0);
  const [filters, filter] = useState<Query>({ page: 1 }),
    [ids, select] = useState<string[]>([]),
    [pair, compare] = useState<z.infer<typeof comparison>>([]);
  const { liveResult, patch } = useScans();
  return (
    <>
      <header className="member-heading">
        <PageHeader
          title="Scan history"
          heading="h1"
          description="Search retained summaries. Original inputs are excluded."
          actions={<NewScan />}
        />
      </header>
      <Resource key={revision} path="dashboard" schema={dashboard}>
        {(d) => (
          <Resource path="history" schema={records} query={{ stars: 'true', pageSize: 1 }}>
            {(stars) => (
              <Metrics
                rows={[]}
                history
                totals={{
                  'Total scans': d.total,
                  'Low-risk scans': d.risks.Low,
                  'Suspicious scans': d.risks.Moderate + d.risks.High + d.risks.Critical,
                  'Bookmarked scans': stars.total,
                }}
              />
            )}
          </Resource>
        )}
      </Resource>
      <Panel>
        <Task
          title="Search"
          submit={async (v) => {
            filter({
              ...Object.fromEntries(Object.entries(v).filter(([, value]) => value)),
              page: 1,
            });
            select([]);
            compare([]);
            return false;
          }}
        >
          <div className="scan-four">
            <Field label="Search" name="query" maxLength={80} required={false} />
            <Field label="Type" name="type" options={['All types', ...kinds]} />
            <Field
              label="Risk"
              name="risk"
              options={['All risks', 'Low', 'Moderate', 'High', 'Critical', 'Unknown']}
            />
            <Field
              label="Sort"
              name="sort"
              options={['Newest', 'Oldest', 'Highest risk', 'Lowest risk']}
            />
          </div>
          <div className="scan-pair">
            <Field type="date" name="from" label="From" required={false} />
            <Field type="date" name="to" label="To" required={false} />
          </div>
          <label>
            <input type="checkbox" name="stars" value="true" /> Bookmarks only
          </label>
        </Task>
      </Panel>
      <Resource path="history" schema={records} query={filters}>
        {(d, reload) => (
          <Panel title="Saved scans">
            {d.items.length ? (
              <DataTable
                label="Saved scans"
                rows={d.items}
                columns={[
                  { key: 'kind', header: 'Type', cell: (r) => <strong>{ui(r.kind)}</strong> },
                  { key: 'date', header: 'Date', cell: (r) => new Date(r.date).toLocaleString() },
                  { key: 'risk', header: 'Risk', cell: (r) => <Rating record={r} /> },
                  {
                    key: 'view',
                    header: 'Details',
                    cell: (r) => (
                      <Go link to={'/results?id=' + r.id}>
                        View
                      </Go>
                    ),
                  },
                  {
                    key: 'actions',
                    header: 'Actions',
                    cell: (r) => (
                      <Row>
                        <label>
                          <input
                            type="checkbox"
                            checked={ids.includes(r.id)}
                            onChange={(e) => {
                              compare([]);
                              select(
                                e.target.checked ? [...ids, r.id] : ids.filter((x) => x !== r.id),
                              );
                            }}
                          />{' '}
                          {ui('Select')}
                        </label>
                        <Task
                          title={r.bookmarked ? 'Remove bookmark' : 'Bookmark'}
                          submit={async () => {
                            await change('history/bookmark', {
                              ids: [r.id],
                              bookmarked: !r.bookmarked,
                            });
                            refresh((n) => n + 1);
                            reload();
                          }}
                        />
                      </Row>
                    ),
                  },
                ]}
              />
            ) : (
              <Row>
                <p>{ui('No matching records')}</p>
                <NewScan />
              </Row>
            )}
            <Pager data={d} go={(page) => filter({ ...filters, page })} />
            <Row>
              {ids.length === 2 && (
                <Task
                  title="Compare"
                  submit={async () => {
                    compare(comparison.parse(await change('history/compare', { ids })));
                    return false;
                  }}
                />
              )}
              {ids.length > 0 && (
                <Task
                  title="Delete selected"
                  submit={async () => {
                    if (!confirm('Permanently delete selected summaries?')) return false;
                    await change('history/delete', { ids });
                    if (liveResult && ids.includes(liveResult.id)) patch({ liveResult: undefined });
                    select([]);
                    compare([]);
                    refresh((n) => n + 1);
                    reload();
                  }}
                />
              )}
              {['json', 'csv', 'print'].map((format) => (
                <Task
                  key={format}
                  title={
                    format === 'print' ? 'Print / Save as PDF' : 'Export ' + format.toUpperCase()
                  }
                  submit={async () => {
                    const selection = { ...filters };
                    delete selection.page;
                    const body = {
                      format: format === 'print' ? 'json' : format,
                      includeOriginal: false,
                      details: true,
                      ...(ids.length ? { ids } : { filters: selection }),
                    };
                    if (format === 'print') {
                      const rows = summary
                        .extend({ signals: str })
                        .array()
                        .parse(await change('history/export', body));
                      printSummaries(rows);
                      return 'Print requested';
                    }
                    download(
                      'history.' + format,
                      format === 'csv'
                        ? await exportHistory(body)
                        : await change('history/export', body),
                    );
                    return 'Download requested';
                  }}
                />
              ))}
            </Row>
            {pair.length > 0 && (
              <div className="scan-pair">
                {pair.map((r) => (
                  <Panel key={r.id} title={r.kind}>
                    <Rating record={r} />
                    {r.signals.map((s) => (
                      <p key={s}>{ui(s)}</p>
                    ))}
                  </Panel>
                ))}
              </div>
            )}
          </Panel>
        )}
      </Resource>
    </>
  );
}
function Inbox() {
  const [page, go] = useState(1),
    { server } = useSession();
  return (
    <Resource path="notifications" schema={notices} query={{ page }}>
      {(d, reload) => {
        async function mark(ids: string[] | 'all', unread = false) {
          await change('notifications', { ids, unread }, 'PATCH');
          await server?.refresh();
          reload();
        }
        return (
          <>
            <header className="member-heading">
              <Row spread>
                <Row>
                  <Icon name="Bell" size={24} />
                  <h1 className="ss-type-display-small">{ui('Notifications')}</h1>
                </Row>
                <Task title="Mark all as read" submit={() => mark('all')} />
              </Row>
            </header>
            {!d.items.length && (
              <Panel>
                <p role="status">{ui('No notifications')}</p>
              </Panel>
            )}
            {d.items.map((n) => (
              <Panel key={n.id}>
                <Row spread>
                  <Row>
                    <Icon name={n.unread ? 'Bell' : 'Check'} size={20} />
                    <strong>{ui(n.title)}</strong>
                  </Row>
                  {new Date(n.time).toLocaleString()}
                  <Task
                    title={n.unread ? 'Mark as read' : 'Mark as unread'}
                    submit={() => mark([n.id], !n.unread)}
                  />
                </Row>
              </Panel>
            ))}
            <Pager data={d} go={go} />
          </>
        );
      }}
    </Resource>
  );
}
export default function Scans() {
  const { pathname } = useLocation();
  return pathname === '/scan' ? (
    <Scanner />
  ) : pathname === '/results' ? (
    <Results />
  ) : pathname === '/history' ? (
    <History />
  ) : pathname === '/notifications' ? (
    <Inbox />
  ) : (
    <Overview />
  );
}
