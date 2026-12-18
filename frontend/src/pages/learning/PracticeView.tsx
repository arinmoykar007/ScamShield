import { ui, numberText } from '../../locales/ui';
import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radio, Checkbox } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { Heading, Panel, Button, Go, Row, Stats, Note, Meter } from '../member/Shared';
import type { modules } from './content';
export type Question = { id: string; prompt: string; choices: string[]; indicators?: string[] };
type Feedback = {
  id: string;
  correct: boolean;
  explanation: string;
  identified?: number;
  expected?: number;
  signs?: number[];
};
type Grade = { score: number; feedback: Feedback[] };
type Signals = Record<number, number[]>;
export function PracticeView({
  topic,
  simulation,
  items,
  previous,
  grade,
  live = false,
}: {
  topic: Pick<(typeof modules)[number], 'id' | 'title' | 'difficulty'>;
  simulation: boolean;
  items: Question[];
  previous?: number;
  live?: boolean;
  grade: (answers: number[], signals: Signals, seconds: number) => Grade | Promise<Grade>;
}) {
  const nav = useNavigate();
  const [pending, busy] = useState(false);
  const [intro, start] = useState(!simulation || live),
    [index, move] = useState(0),
    [answers, set] = useState<number[]>([]),
    [flags, mark] = useState<number[]>([]),
    [signals, tick] = useState<Record<number, number[]>>({}),
    [hint, reveal] = useState(false),
    [exit, ask] = useState(false),
    [error, warn] = useState(''),
    [result, finish] = useState<Grade>();
  const [since, time] = useState(Date.now),
    [seconds, elapsed] = useState(0);

  const prompt = useRef<HTMLLegendElement>(null);
  useLayoutEffect(() => {
    if (!intro && !result) prompt.current?.focus();
  }, [index, intro, result]);
  const title = simulation
    ? 'Scam identification simulator'
    : topic.id === '0'
      ? 'Phishing awareness quiz'
      : topic.title + ' · Awareness quiz';
  const count = items.length,
    last = index === count - 1;
  const modulePath = '/learning/module/' + topic.id;
  function reset() {
    start(false);
    move(0);
    set([]);
    mark([]);
    tick({});
    reveal(false);
    finish(undefined);
    time(Date.now());
    warn('');
  }
  function jump(i: number) {
    move(i);
    warn('');
    reveal(false);
  }
  async function submit() {
    if (pending) return;
    const missing = items.findIndex((_, i) => answers[i] === undefined);
    if (missing >= 0) {
      jump(missing);
      warn('Choose an answer for each question before submitting.');
      return;
    }
    if (!navigator.onLine) {
      warn('Submission failed. Answers retained. Reconnect to retry.');
      return;
    }
    const duration = Math.round((Date.now() - since) / 1000);
    busy(true);
    try {
      const response = grade(answers, signals, duration);
      const data = response instanceof Promise ? await response : response;
      elapsed(duration);
      finish(data);
      document.querySelector('.sl-area')?.scrollTo?.(0, 0);
    } catch {
      warn('Submission failed. Answers retained. Reconnect to retry.');
    } finally {
      busy(false);
    }
  }
  if (intro)
    return (
      <>
        <Heading code={simulation ? '07.8' : '07.5'} title={title} />
        <div className="practice-intro">
          <Panel title={simulation ? 'Scam simulator' : 'Ready to test your knowledge?'}>
            <strong>
              {simulation ? ui('Training only') : ui('10 questions · About 5 minutes')} ·{' '}
              {ui(topic.difficulty)}
            </strong>
            <strong>{ui('Instructions')}</strong>
            <p>
              {ui(
                simulation
                  ? 'Choose a decision and select any warning signs. Only decisions count toward accuracy.'
                  : 'Choose one answer per question. Review flagged questions before submitting. No time limit. Includes general safety questions.',
              )}
            </p>
            <strong>
              {ui('Previous best')} ·{' '}
              {previous === undefined ? ui('No attempts yet') : numberText(previous) + '%'}
            </strong>
          </Panel>
        </div>
        <Row>
          <Button onClick={reset}>{simulation ? 'Start practice' : 'Start quiz'}</Button>
          <Go to={simulation ? '/learning' : modulePath}>
            {simulation ? 'Learning Centre' : 'Back to module'}
          </Go>
        </Row>
      </>
    );
  if (result) {
    const right = result.feedback.filter((f) => f.correct).length;
    const hits = result.feedback.reduce((sum, f) => sum + (f.identified ?? 0), 0);
    const available = result.feedback.reduce((sum, f) => sum + (f.signs?.length ?? 0), 0);
    return (
      <>
        <Heading
          code={simulation ? '07.9' : '07.7'}
          title={simulation ? 'Simulation results' : 'Quiz results'}
        />
        <div className="practice-results" data-simulation={simulation}>
          <Stats
            items={
              simulation
                ? {
                    Accuracy: result.score + '%',
                    'Correct decisions': right + '/' + count,
                    'Signs identified': available ? hits + '/' + available : hits,
                    ...(live
                      ? { Incorrect: count - right }
                      : {
                          'False alarms': result.feedback.filter(
                            (f, i) => f.expected === 0 && answers[i] === 1,
                          ).length,
                        }),
                  }
                : {
                    'Quiz score': result.score + '%',
                    Correct: right,
                    Incorrect: count - right,
                    'Time taken':
                      Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'),
                  }
            }
          />
        </div>
        <Panel title={simulation ? 'Scenario feedback' : 'Answer explanations'}>
          {result.feedback.map((f, i) => {
            const q = items[i];
            return (
              <Note
                key={f.id}
                title={
                  ui(f.correct ? 'Correct' : simulation ? 'Needs improvement' : 'Incorrect') +
                  ' · ' +
                  ui(simulation ? 'Scenario' : 'Question') +
                  ' ' +
                  numberText(i + 1)
                }
                tone={f.correct ? 'good' : simulation ? 'warning' : 'error'}
              >
                <p>{ui(q.prompt)}</p>
                <p>
                  {ui(simulation ? 'Your decision' : 'Your answer')} · {ui(q.choices[answers[i]])}
                </p>
                {f.expected !== undefined && !f.correct && (
                  <p>
                    {ui('Correct answer')} · {ui(q.choices[f.expected])}
                  </p>
                )}
                {simulation && (
                  <>
                    <p>
                      {ui('Your selections')} ·{' '}
                      {signals[i]?.map((k) => ui(q.indicators![k])).join(', ') || ui('None')}
                    </p>
                    {f.signs && (
                      <p>
                        {ui('Warning signs')} ·{' '}
                        {f.signs.map((k) => ui(q.indicators![k])).join(', ') || ui('None evident')}
                      </p>
                    )}
                    <p>
                      {ui('Signs identified')} · {numberText(f.identified ?? 0)}
                    </p>
                  </>
                )}
                <p>{ui(f.explanation)}</p>
              </Note>
            );
          })}
        </Panel>
        <Row>
          <Button onClick={reset}>{simulation ? 'Practice again' : 'Retake quiz'}</Button>
          <Go to={simulation ? '/learning/topics' : modulePath}>Review lessons</Go>
          <Go to="/learning">Continue learning</Go>
        </Row>
      </>
    );
  }
  const q = items[index],
    checked = signals[index] ?? [];
  const [channel, ...details] = q.prompt.split(' · ');
  return (
    <>
      <Heading code={simulation ? '07.8' : '07.6'} title={title} />
      <Panel
        title={
          ui(simulation ? 'Scenario' : 'Question') +
          ' ' +
          numberText(index + 1) +
          (ui('Question') === 'Question' ? ' of ' : ' / ') +
          numberText(count) +
          (simulation ? ' · ' + channel : '')
        }
      >
        <Meter
          label={simulation ? 'Scenario progress' : 'Quiz progress'}
          value={Math.round((100 * (index + 1)) / count)}
        />
        {simulation && (
          <Note title={details.slice(0, -1).join(' · ')}>
            <span lang="en">{details.at(-1)}</span>
          </Note>
        )}
        <fieldset key={q.id} disabled={pending} className="practice-options">
          <legend ref={prompt} tabIndex={-1} className="member-question" aria-live="polite">
            {ui(simulation ? 'What do you think about this message?' : q.prompt)}
          </legend>
          <div className={simulation ? 'member-three decisions' : 'practice-answers'}>
            {q.choices.map((label, i) => (
              <div className="member-option" key={i}>
                <Radio
                  label={label}
                  value={i}
                  name={'answer-' + q.id}
                  checked={answers[index] === i}
                  onChange={() => {
                    const a = [...answers];
                    a[index] = i;
                    set(a);
                    warn('');
                  }}
                />
              </div>
            ))}
          </div>
        </fieldset>
        {simulation ? (
          <>
            <fieldset disabled={pending} className="practice-options">
              <legend>{ui('Select warning signs')}</legend>
              <div className="member-three">
                {q.indicators?.map((label, i) => (
                  <div className="member-option" key={q.id + '-' + i}>
                    <Checkbox
                      label={label}
                      name={'sign-' + q.id + '-' + i}
                      checked={checked.includes(i)}
                      onChange={(e) =>
                        tick({
                          ...signals,
                          [index]: e.target.checked
                            ? [...checked, i]
                            : checked.filter((v) => v !== i),
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </fieldset>
            {hint && (
              <p role="status">{ui('Consider the sender, urgency and any request for action.')}</p>
            )}
          </>
        ) : (
          <div className="member-numbers">
            {items.map((_, i) => (
              <Button
                key={i}
                size="small"
                disabled={pending}
                aria-current={index === i ? 'step' : undefined}
                aria-label={
                  ui('Question') +
                  ' ' +
                  numberText(i + 1) +
                  (flags.includes(i) ? ' ' + ui('flagged') : '')
                }
                appearance={
                  index === i ? 'primary' : answers[i] !== undefined ? 'secondary' : 'outline'
                }
                leadingIcon={flags.includes(i) ? 'Flag' : undefined}
                onClick={() => jump(i)}
              >
                {numberText(i + 1)}
              </Button>
            ))}
          </div>
        )}
        {error && <p role="alert">{ui(error)}</p>}
        <Row>
          <Button
            disabled={pending || answers[index] === undefined}
            onClick={() => (last ? submit() : jump(index + 1))}
          >
            {pending
              ? 'Processing…'
              : error.includes('failed')
                ? 'Retry submission'
                : simulation
                  ? 'Submit decision'
                  : last
                    ? 'Submit quiz'
                    : 'Next question'}
          </Button>
          {(!simulation || index > 0) && (
            <Button
              appearance="secondary"
              disabled={pending || !index}
              onClick={() => jump(index - 1)}
            >
              Previous
            </Button>
          )}
          {simulation ? (
            <Button appearance="secondary" disabled={pending} onClick={() => reveal(!hint)}>
              {hint ? 'Hide hint' : 'Show hint'}
            </Button>
          ) : (
            <Button
              appearance="secondary"
              disabled={pending}
              aria-pressed={flags.includes(index)}
              onClick={() =>
                mark(flags.includes(index) ? flags.filter((v) => v !== index) : [...flags, index])
              }
            >
              {flags.includes(index) ? 'Remove flag' : 'Flag for review'}
            </Button>
          )}
          <Button appearance="outline" disabled={pending} onClick={() => ask(true)}>
            {simulation ? 'Exit practice' : 'Exit quiz'}
          </Button>
        </Row>
        {!simulation && !last && (
          <p className="ss-type-caption-default">{ui('Submit quiz available on final question')}</p>
        )}
      </Panel>
      {simulation && (
        <Note title="Training only">
          {ui('Fictional scenarios. A low-risk appearance is no proof of authenticity.')}
        </Note>
      )}
      {exit && (
        <Dialog
          copy={{
            title: 'Exit this attempt?',
            description: 'Your unfinished answers will be discarded.',
            cancel: 'Resume attempt',
            confirm: 'Exit',
          }}
          onCancel={() => ask(false)}
          onConfirm={() => nav('/learning')}
        />
      )}
    </>
  );
}
