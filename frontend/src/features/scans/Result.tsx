import { ui } from '../../locales/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageHeader, Row } from '../../components/ui/layout/Layout';
import { Button } from '../../components/ui/buttons';
import { Checkbox, LanguageSelect, Radio, TextArea } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { SharedState } from '../../components/ui/feedback/SharedState';
import {
  RiskScore,
  RiskProgressBar,
  RiskBadge,
  EvidenceHighlight,
} from '../../components/shared/risk/Indicators';
import { day, original, rules, type Scan } from './analysis';
import { Official } from '../../pages/member/Shared';
import { explanation } from './explanation';
import { Panel, NewScan, Hint } from './Common';
import { ExportPanel } from './ExportPanel';
import { useScans } from './repository';

function submittedContent(scan: Scan) {
  const text = original(scan.input);
  // Scoring counts each rule once. Show every occurrence of the rules that contributed evidence.
  const matches = rules
    .flatMap(([label, , pattern]) => {
      if (!scan.evidence.some((e) => e.label === label)) return [];
      return Array.from(text.matchAll(new RegExp(pattern.source, pattern.flags + 'g')), (m) => ({
        start: m.index,
        end: m.index + m[0].length,
      }));
    })
    .sort((a, b) => a.start - b.start);
  const spans: typeof matches = [];
  for (const match of matches) {
    const last = spans.at(-1);
    if (last && match.start < last.end) last.end = Math.max(last.end, match.end);
    else spans.push(match);
  }
  const treatment =
    scan.severity === 'Low' || scan.severity === 'Unknown' ? 'Neutral' : scan.severity;
  let cursor = 0;
  const parts = spans.flatMap(({ start, end }) => {
    const before = text.slice(cursor, start);
    cursor = end;
    return [
      before,
      <EvidenceHighlight key={start} treatment={treatment} text={text.slice(start, end)} />,
    ];
  });
  return [...parts, text.slice(cursor)];
}
const steps = [
  ['Avoid responding', 'Do not send codes, credentials or payments.'],
  ['Verify independently', 'Use an official contact you already trust.'],
  ['Preserve evidence', 'Keep relevant records securely and privately.'],
  ['If money was shared', 'Contact your bank promptly through its official channel.'],
];
function Plan({ r }: { r: Scan }) {
  const { plans, patch } = useScans();
  const [items, set] = useState(plans[r.id] ?? []);
  const [saved, done] = useState(false);
  return (
    <>
      <Panel title="Immediate actions">
        {steps.map(([label, text], i) => (
          <div className="scan-line" key={label}>
            <Checkbox
              label={'0' + (i + 1) + '  ' + ui(label)}
              checked={items.includes(label)}
              onChange={(e) => {
                done(false);
                set(e.target.checked ? [...items, label] : items.filter((v) => v !== label));
              }}
            />
            <p>{ui(text)}</p>
          </div>
        ))}
        <Row>
          <Button
            onClick={() => {
              patch({ plans: { ...plans, [r.id]: items } });
              done(true);
            }}
          >
            Save safety plan
          </Button>
          <span role="status">
            {ui(
              saved
                ? 'Checklist saved for this session.'
                : 'Save the result to revisit it from history.',
            )}
          </span>
        </Row>
      </Panel>
      <Hint title="Recommendations">
        {[...new Set(r.evidence.map((e) => ui(e.reason)))].join(' ') ||
          'Review the context before acting.'}
      </Hint>
    </>
  );
}
function Feedback({ r }: { r: Scan }) {
  const { feedback, patch } = useScans();
  const [confirm, ask] = useState(false);
  const [choice, set] = useState('');
  const [note, edit] = useState('');
  return (
    <Panel title="Was this analysis helpful?">
      <Row>
        {[
          'Helpful',
          'Not helpful',
          'Incorrect warning',
          'Missed indicator',
          'Unclear explanation',
        ].map((label) => (
          <Radio
            key={label}
            name="feedback"
            label={label}
            checked={choice === label}
            onChange={() => set(label)}
          />
        ))}
      </Row>
      <TextArea
        label="Describe the issue"
        placeholder="Leave out personal information."
        maxLength={500}
        value={note}
        onChange={(e) => edit(e.target.value)}
      />
      <Row>
        <Button
          disabled={!choice || feedback[r.id] === choice + ' ' + note}
          onClick={() => ask(true)}
        >
          Submit feedback
        </Button>
        {confirm && (
          <Dialog
            copy={{
              title: 'Submit feedback?',
              description:
                'Review your note for personal information. This replaces any earlier feedback for this demo result.',
              confirm: 'Confirm feedback',
              cancel: 'Keep editing',
            }}
            onCancel={() => ask(false)}
            onConfirm={() => {
              patch({ feedback: { ...feedback, [r.id]: choice + ' ' + note } });
              ask(false);
            }}
          />
        )}
        <span role="status">
          {ui(
            feedback[r.id]
              ? 'Feedback recorded locally. Nothing was sent.'
              : 'Demo feedback stays in this session.',
          )}
        </span>
      </Row>
    </Panel>
  );
}
export function Result() {
  const { current: r, patch, rows, save, bookmark, language } = useScans();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const lang = language || i18n.language;
  const { member } = useScans();
  const [view, set] = useState(member.preferences.detail);
  function show(value: string) {
    set(value);
    document.querySelector('.sl-area')?.scrollTo?.(0, 0);
    document.querySelector('main')?.focus();
  }
  if (!r)
    return (
      <SharedState
        state={{
          kind: 'Empty',
          tone: 'brand',
          title: 'No scan selected',
          description: 'Run a scan or open a saved result from history.',
          action: 'View history',
        }}
        onAction={() => navigate('/history')}
      />
    );
  const saved = rows.find((row) => row.id === r.id);
  const failed = r.status === 'Failed';
  const detail = view === 'Detailed analysis';
  const overview = view === 'Overview';
  const title = overview
    ? failed
      ? 'Analysis failed'
      : r.input.kind + ' scan result'
    : detail
      ? 'Understand your risk score'
      : view;
  return (
    <>
      <PageHeader
        heading="h1"
        title={title}
        description={[r.id, day(r.date), ui('Illustrative result'), ui(r.status)].join(' · ')}
        actions={<NewScan />}
      />
      {!overview && (
        <Row>
          <Button appearance="link" leadingIcon="ChevronLeft" onClick={() => show('Overview')}>
            Back to result
          </Button>
        </Row>
      )}
      {view === 'Your safety plan' ? (
        <Plan r={r} />
      ) : view === 'Feedback' ? (
        <Feedback r={r} />
      ) : view === 'Save / export' ? (
        <ExportPanel rows={[r]} share close={() => show('Overview')} />
      ) : (
        <>
          <Panel title="Risk assessment">
            <Row>
              <RiskScore score={r.score} inline size="Large" />
              <RiskBadge severity={r.severity} label={ui(r.severity + ' risk')} />
              <span>
                {ui(
                  r.score === null
                    ? 'No reliable score available.'
                    : 'Illustrative points, not a probability of fraud.',
                )}
              </span>
            </Row>
            <RiskProgressBar embedded score={r.score} />
            <div className="scan-language">
              <p lang={lang}>{explanation(r, lang)}</p>
              <LanguageSelect
                label="Explanation language"
                value={lang}
                onValueChange={(language) => patch({ language })}
              />
            </div>
          </Panel>
          <div className="scan-pair">
            <Panel
              title={
                r.input.kind === 'Screenshot'
                  ? 'Reviewed screenshot text'
                  : 'Submitted ' + (r.input.kind === 'URL' ? 'URL' : r.input.kind.toLowerCase())
              }
            >
              <div dir="auto" className="scan-original">
                {submittedContent(r)}
              </div>
              {r.input.kind === 'Screenshot' && <p>{ui('Manual or sample text only · No OCR')}</p>}
              {r.input.kind === 'Email' && <p>{ui('Sender identity has not been verified.')}</p>}
              {(r.input.kind === 'URL' || /https?:\/\//i.test(original(r.input))) && (
                <p>{ui('URL reputation unavailable. No link was opened.')}</p>
              )}
            </Panel>
            <Panel
              title={detail ? 'Illustrative score contributions' : 'Detected warning indicators'}
            >
              {r.evidence.map((e) => (
                <div className="scan-line" key={e.label}>
                  <Row spread>
                    <strong>{ui(e.label)}</strong>
                    <EvidenceHighlight
                      treatment={
                        r.severity === 'Low' || r.severity === 'Unknown' ? 'Neutral' : r.severity
                      }
                      text={e.match}
                    />
                    {detail && <strong>+{e.points}</strong>}
                  </Row>
                  <p>{ui(e.reason)}</p>
                </div>
              ))}
              {!r.evidence.length && (
                <p>
                  {ui(
                    failed
                      ? 'Analysis could not finish. Retry the scan.'
                      : r.score === null
                        ? 'Insufficient context. Retry with more information.'
                        : 'No matching warning patterns. Other risks may exist.',
                  )}
                </p>
              )}
              {detail && (
                <p>
                  {ui('Total')}: {r.score ?? 'N/A'} ·{' '}
                  {ui('Each pattern counts once, capped at 100 points.')}
                </p>
              )}
            </Panel>
          </div>
          {member.preferences.regional && <Official />}
          {member.preferences.actions && overview && r.evidence.length > 0 && (
            <Hint title="Recommended action">{r.evidence[0].reason}</Hint>
          )}
          <Row>
            {overview && (
              <Button onClick={() => show('Detailed analysis')}>Detailed analysis</Button>
            )}
            <Button appearance="outline" onClick={() => show('Your safety plan')}>
              Your safety plan
            </Button>
            <Button appearance="outline" onClick={() => show('Save / export')}>
              Save / export
            </Button>
            <Button appearance="ghost" onClick={() => show('Feedback')}>
              Feedback
            </Button>
          </Row>
        </>
      )}
      <Row>
        {!failed &&
          (saved ? (
            <Button appearance="outline" onClick={() => bookmark([r.id], !saved.bookmarked)}>
              {saved.bookmarked ? 'Remove bookmark' : 'Bookmark'}
            </Button>
          ) : (
            <Button leadingIcon="History" onClick={save}>
              Save to history
            </Button>
          ))}
        <Button
          appearance="outline"
          onClick={() => {
            patch({ draft: r.input });
            navigate('/scan');
          }}
        >
          {failed || r.score === null ? 'Retry' : 'Re-scan'}
        </Button>
        <Button appearance="link" onClick={() => navigate('/history')}>
          View history
        </Button>
        <span role="status">
          {ui(saved ? 'Saved in this session' : 'Demo only · No live detection')}
        </span>
      </Row>
    </>
  );
}
