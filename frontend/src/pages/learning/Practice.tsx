import { ui, numberText } from '../../locales/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radio, Checkbox } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { Heading, Panel, Button, Go, Row, Stats, Note, Meter } from '../member/Shared';
import { useMember } from '../member/useMember';
import { questions, scenarios, score, modules } from './content';
const decisions = ['Likely genuine', 'Suspicious', 'Not sure'];
export function Practice({
  topic,
  simulation = false,
}: {
  topic: (typeof modules)[number];
  simulation?: boolean;
}) {
  const { activity, update } = useMember(),
    nav = useNavigate();
  const [intro, start] = useState(!simulation),
    [index, move] = useState(0),
    [answers, set] = useState<number[]>([]),
    [flags, mark] = useState<number[]>([]),
    [signals, tick] = useState<Record<number, number[]>>({}),
    [hint, reveal] = useState(false),
    [exit, ask] = useState(false),
    [error, warn] = useState(''),
    [result, finish] = useState(false);
  const [since, time] = useState(Date.now),
    [seconds, elapsed] = useState(0);
  const id = simulation ? 'sim' : 'q' + topic.id;
  const title = simulation
    ? 'Scam identification simulator'
    : topic.id === '0'
      ? 'Phishing awareness quiz'
      : topic.title + ' · Awareness quiz';
  const quiz =
    topic.id === '0'
      ? questions
      : [
          [
            'Which response best fits this example? ' + topic.example,
            [topic.tip, 'Follow the request', 'Share a code', 'Pay first'].join('|'),
            0,
            topic.body,
          ] as const,
          ...questions.slice(1),
        ];
  const correct = simulation
    ? scenarios.map((s) => decisions.indexOf(s[3]))
    : quiz.map((q) => q[2]);
  const count = correct.length,
    last = index === count - 1;
  const percent = score(answers, correct),
    right = correct.filter((v, i) => answers[i] === v).length;
  const modulePath = '/learning/module/' + topic.id;
  const previous = activity.find((a) => a.id === id);
  function reset() {
    start(false);
    move(0);
    set([]);
    mark([]);
    tick({});
    reveal(false);
    finish(false);
    time(Date.now());
    warn('');
  }
  function jump(i: number) {
    move(i);
    warn('');
    reveal(false);
  }
  function submit(submittedAt: number) {
    const missing = correct.findIndex((_, i) => answers[i] === undefined);
    if (missing >= 0) {
      jump(missing);
      warn('Choose an answer for each question before submitting.');
      return;
    }
    if (!navigator.onLine) {
      warn('Submission failed. Answers retained. Reconnect to retry.');
      return;
    }
    const duration = Math.round((submittedAt - since) / 1000);
    elapsed(duration);
    const record = {
      id,
      date: submittedAt,
      minutes: Math.max(1, Math.ceil(duration / 60)),
      score: Math.max(previous?.score ?? 0, percent),
    };
    // Keep time in its original day while counting only one best score per activity.
    const history = activity.map((a) =>
      a.id === id ? { id: 'practice', date: a.date, minutes: a.minutes } : a,
    );
    update({ activity: [...history, record] });
    finish(true);
    document.querySelector('.sl-area')?.scrollTo?.(0, 0);
  }
  if (intro)
    return (
      <>
        <Heading code="07.5" title={title} />
        <Panel title="Ready to test your knowledge?">
          {ui('10 questions · About 5 minutes')} · {ui(topic.difficulty)}
          <strong>{ui('Instructions')}</strong>
          <p>
            {ui(
              'Choose one answer per question. Review flagged questions before submitting. No time limit. Includes general safety questions.',
            )}
          </p>
          <strong>
            {ui('Previous best')} ·{' '}
            {previous?.score !== undefined
              ? numberText(previous.score) + '%'
              : ui('No attempts yet')}
          </strong>
        </Panel>
        <Row>
          <Button onClick={reset}>Start quiz</Button>
          <Go to={modulePath}>Back to module</Go>
        </Row>
      </>
    );
  if (result) {
    const hits = scenarios.reduce(
      (n, s, i) => n + s[5].filter((v) => signals[i]?.includes(v)).length,
      0,
    );
    return (
      <>
        <Heading
          code={simulation ? '07.9' : '07.7'}
          title={simulation ? 'Simulation results' : 'Quiz results'}
        />
        {simulation ? (
          <Stats
            items={{
              Accuracy: percent + '%',
              'Correct decisions': right + '/' + count,
              'Signs identified': hits + '/' + scenarios.reduce((sum, s) => sum + s[5].length, 0),
              'False alarms': scenarios.filter(
                (s, i) => s[3] === 'Likely genuine' && answers[i] === 1,
              ).length,
            }}
          />
        ) : (
          <Stats
            items={{
              'Quiz score': percent + '%',
              Correct: right,
              Incorrect: count - right,
              'Time taken': Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'),
            }}
          />
        )}
        <Panel title={simulation ? 'Scenario feedback' : 'Answer explanations'}>
          {correct.map((v, i) => {
            const s = scenarios[i],
              q = quiz[i];
            return (
              <Note
                key={i}
                title={
                  ui(answers[i] === v ? 'Correct' : 'Needs improvement') +
                  ' · ' +
                  (simulation ? s[0] + ' — ' + ui(s[3]) : ui('Question') + ' ' + numberText(i + 1))
                }
                tone={answers[i] === v ? 'good' : 'warning'}
              >
                {simulation ? (
                  <>
                    {s[2]}
                    <br />
                    {ui('Your decision')} · {ui(decisions[answers[i]])}
                    <br />
                    {ui('Warning signs')} ·{' '}
                    {s[5].map((k) => ui(s[4][k])).join(', ') || ui('None evident')}
                    <br />
                    {ui('Your selections')} ·{' '}
                    {signals[i]?.map((k) => ui(s[4][k])).join(', ') || ui('None')}
                    <br />
                    {ui(s[6])}
                  </>
                ) : (
                  <>
                    {ui(q[0])}
                    <br />
                    {ui('Your answer')} · {ui(q[1].split('|')[answers[i]])}
                    <br />
                    {ui('Correct answer')} · {ui(q[1].split('|')[v])}. {ui(q[3])}
                  </>
                )}
              </Note>
            );
          })}
        </Panel>
        <Row>
          <Button onClick={reset}>{simulation ? 'Practice again' : 'Retake quiz'}</Button>
          <Go to={modulePath}>Review lessons</Go>
          <Go to="/learning">Continue learning</Go>
        </Row>
      </>
    );
  }
  const s = scenarios[index],
    q = quiz[index],
    checked = signals[index] ?? [];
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
          (simulation ? ' · ' + s[0] : '')
        }
      >
        <Meter
          label={simulation ? 'Scenario progress' : 'Quiz progress'}
          value={(100 * (index + 1)) / count}
        />
        {simulation && (
          <Note title={s[1]}>
            <span lang="en">{s[2]}</span>
          </Note>
        )}
        <strong className="member-question" aria-live="polite">
          {ui(simulation ? 'What do you think about this message?' : q[0])}
        </strong>
        {(simulation ? decisions : q[1].split('|')).map((label, i) => (
          <div className="member-option" key={label}>
            <Radio
              label={label}
              name="answer"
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
        {simulation ? (
          <>
            <strong>{ui('Select warning signs')}</strong>
            <Row>
              {s[4].map((label, i) => (
                <Checkbox
                  key={label}
                  label={label}
                  checked={checked.includes(i)}
                  onChange={(e) =>
                    tick({
                      ...signals,
                      [index]: e.target.checked ? [...checked, i] : checked.filter((v) => v !== i),
                    })
                  }
                />
              ))}
            </Row>
            {hint && (
              <p role="status">{ui('Consider the sender, urgency and any request for action.')}</p>
            )}
          </>
        ) : (
          <div className="member-numbers">
            {quiz.map((_, i) => (
              <Button
                key={i}
                size="small"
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
            disabled={answers[index] === undefined}
            onClick={() => (last ? submit(Date.now()) : jump(index + 1))}
          >
            {error.includes('failed')
              ? 'Retry submission'
              : simulation
                ? 'Submit decision'
                : last
                  ? 'Submit quiz'
                  : 'Next question'}
          </Button>
          {!simulation && (
            <Button appearance="secondary" disabled={!index} onClick={() => jump(index - 1)}>
              Previous
            </Button>
          )}
          {simulation ? (
            <Button appearance="secondary" onClick={() => reveal(!hint)}>
              {hint ? 'Hide hint' : 'Show hint'}
            </Button>
          ) : (
            <Button
              appearance="secondary"
              aria-pressed={flags.includes(index)}
              onClick={() =>
                mark(flags.includes(index) ? flags.filter((v) => v !== index) : [...flags, index])
              }
            >
              {flags.includes(index) ? 'Remove flag' : 'Flag for review'}
            </Button>
          )}
          <Button appearance="outline" onClick={() => ask(true)}>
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
