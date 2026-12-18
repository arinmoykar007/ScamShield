import { ui } from '../../locales/ui';
import { useEffect, useEffectEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Pagination } from '../../components/ui/tables/Controls';
import { ToastViewport } from '../../components/ui/feedback/Notifications';
import { useToasts } from '../../components/ui/feedback/useToasts';
import { day, daysAgo } from '../../features/scans/analysis';
import {
  Heading,
  Panel,
  Button,
  Go,
  Row,
  Stats,
  Note,
  Meter,
  Copy,
  Unavailable,
  Search,
  Pick,
} from '../member/Shared';
import { useMember } from '../member/useMember';
import type { modules as catalog } from './content';
import type { Activity } from '../member/model';
import type { ReactNode } from 'react';
import './learning.css';
type LearningData = {
  modules: typeof catalog;
  activity: Activity[];
  saved: string[];
  awards: Record<string, boolean>;
  live?: {
    bookmark: (id: string, saved: boolean) => Promise<void>;
    complete: (id: string) => Promise<void>;
  };
};
function library(data: LearningData) {
  const modules = data.modules,
    lessons = modules.flatMap((m) => m.lessons);
  const done = data.activity.filter((a) => lessons.some((l) => l.id === a.id)).map((a) => a.id);
  const topicFor = (id: string) => modules.find((m) => m.id === id.split('-')[0]);
  return { modules, lessons, done, topicFor };
}

const resource = (id: string) => '/learning/' + (id.includes('-') ? 'lesson/' : 'module/') + id;
function Bookmark({ id, inList, data }: { id: string; inList?: boolean; data: LearningData }) {
  const { update } = useMember();
  const { saved, live } = data;
  const exists = saved.includes(id);
  const [pending, busy] = useState(false),
    [failed, warn] = useState(false);
  async function toggle() {
    if (!live) {
      update({ saved: exists ? saved.filter((k) => k !== id) : [id, ...saved] });
      return;
    }
    busy(true);
    warn(false);
    try {
      await live.bookmark(id, !exists);
    } catch {
      warn(true);
    } finally {
      busy(false);
    }
  }
  return (
    <>
      {' '}
      <Button
        appearance="secondary"
        leadingIcon="Flag"
        aria-pressed={exists}
        disabled={pending}
        onClick={toggle}
      >
        {exists ? 'Remove bookmark' : id.includes('-') ? 'Bookmark lesson' : 'Bookmark module'}
      </Button>
      {failed && <span role="alert">{ui('Could not save changes. Try again.')}</span>}
      {exists && !inList && (
        <Go link to="/learning/saved">
          View saved resources
        </Go>
      )}
    </>
  );
}
function Catalogue({ view, data }: { view: string; data: LearningData }) {
  const { recent } = useMember();
  const { saved } = data;
  const { modules, lessons, done, topicFor } = library(data);
  const [query, set] = useState(''),
    [advanced, open] = useState(false),
    [filters, apply] = useState<Record<string, string>>({}),
    [page, go] = useState(1);
  const fields: Record<string, string[]> = {
    Category: ['All categories', ...modules.map((m) => m.title)],
    Difficulty: ['All levels', 'Beginner', 'Intermediate'],
    'Content type': ['Lessons & quizzes', 'Lessons', 'Quizzes'],
    Completion: ['Any progress', 'Not started', 'In progress', 'Completed'],
    Duration: ['Any duration', 'Up to 20 min', 'Over 20 min'],
    'Sort by': ['Most relevant', 'Alphabetical', 'Shortest first'],
  };
  const catalogue = view === 'topics';
  const label = (id: string) => lessons.find((l) => l.id === id)?.name ?? topicFor(id)?.title ?? '';
  const rows = (catalogue ? modules.map((m) => m.id) : view === 'saved' ? saved : recent).filter(
    (id) => {
      const m = topicFor(id);
      if (!m || (id.includes('-') && !lessons.some((l) => l.id === id))) return false;
      const count = m.lessons.filter((l) => done.includes(l.id)).length;
      const state =
        count === 0 ? 'Not started' : count === m.lessons.length ? 'Completed' : 'In progress';
      return (
        [m.title, ...(catalogue ? m.lessons.map((l) => l.name) : [label(id)]), 'quiz']
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (!filters.Category || filters.Category === m.title) &&
        (!filters.Difficulty || filters.Difficulty === m.difficulty) &&
        (!filters.Completion || filters.Completion === state) &&
        (!filters.Duration || (filters.Duration === 'Up to 20 min') === m.lessons.length <= 4)
      );
    },
  );
  if (filters['Sort by'] === 'Alphabetical') rows.sort((a, b) => label(a).localeCompare(label(b)));
  if (filters['Sort by'] === 'Shortest first')
    rows.sort((a, b) => topicFor(a)!.lessons.length - topicFor(b)!.lessons.length);
  function reset() {
    set('');
    apply({});
    go(1);
  }
  return (
    <>
      <Heading
        code={catalogue ? (advanced ? '07.12' : '07.2') : '07.11'}
        title={
          catalogue
            ? 'Explore learning topics'
            : view === 'saved'
              ? 'Saved learning resources'
              : 'Recently viewed'
        }
      />
      <Panel title={catalogue ? 'Find learning resources' : 'Learning resources'}>
        <Search
          placeholder="Search lessons, topics or quizzes"
          value={query}
          set={(v) => {
            set(v);
            go(1);
          }}
        />
        {catalogue && (
          <Row>
            <Button onClick={reset}>All topics</Button>
            <Button
              appearance="secondary"
              onClick={() => {
                set('');
                apply({ Difficulty: 'Beginner', Completion: 'Not started' });
              }}
            >
              Recommended
            </Button>
            <Button appearance="secondary" aria-expanded={advanced} onClick={() => open(!advanced)}>
              Advanced filters
            </Button>
          </Row>
        )}
        {advanced && (
          <>
            <div className="scan-pair">
              {Object.entries(fields).map(([key, options]) => (
                <Pick
                  key={key}
                  label={key}
                  options={options}
                  value={filters[key] || options[0]}
                  set={(v) => apply({ ...filters, [key]: v === options[0] ? '' : v })}
                />
              ))}
            </div>
            <Row>
              <Button onClick={() => open(false)}>Apply filters</Button>
              <Button appearance="outline" onClick={reset}>
                Reset filters
              </Button>
            </Row>
          </>
        )}
        {Object.values(filters).filter(Boolean).join(' · ')}
      </Panel>
      <div className="scan-pair">
        {(catalogue
          ? rows
          : rows.slice(
              (Math.min(page, Math.ceil(rows.length / 6)) - 1) * 6,
              Math.min(page, Math.ceil(rows.length / 6)) * 6,
            )
        ).map((id) => {
          const m = topicFor(id)!,
            quiz = filters['Content type'] === 'Quizzes';
          return (
            <Panel key={id} title={label(id)}>
              <p>
                {id.includes('-') ? '5 min' : quiz ? '10 questions' : m.lessons.length + ' lessons'}{' '}
                · {ui(m.difficulty)}
              </p>
              <Go primary to={quiz ? '/learning/quiz/' + id : resource(id)}>
                {quiz ? 'Take quiz' : catalogue ? 'Explore topic' : 'Open'}
              </Go>
              {view === 'saved' && <Bookmark data={data} id={id} inList />}
            </Panel>
          );
        })}
      </div>
      {!rows.length && (
        <Panel title={query || catalogue ? 'No matching resources' : 'No resources yet'}>
          <Row>
            <Button onClick={reset}>Reset filters</Button>
            <Go to="/learning/topics">Explore topics</Go>
          </Row>
        </Panel>
      )}
      {!catalogue && rows.length > 0 && (
        <Pagination
          page={Math.min(page, Math.ceil(rows.length / 6))}
          pageSize={6}
          total={rows.length}
          noun="resources"
          onPage={go}
        />
      )}
      <Row>
        <Go to="/learning">Learning Centre</Go>
        <Go to="/learning/saved">Saved resources</Go>
      </Row>
    </>
  );
}
export function LearningView({
  view,
  id,
  data,
  exercise,
}: {
  view: string;
  id: string;
  data: LearningData;
  exercise: (topic: (typeof catalog)[number], simulation: boolean) => ReactNode;
}) {
  const { activity, awards, live } = data;
  const { lessons, done, topicFor } = library(data);
  const { update, recent, preferences } = useMember(),
    nav = useNavigate(),
    toasts = useToasts();
  const location = useLocation();
  const visit = useEffectEvent(() => {
    if (view === 'lesson' && lessons.some((l) => l.id === id) && recent[0] !== id)
      update({ recent: [id, ...recent.filter((k) => k !== id)] });
    if (location.state?.completed)
      toasts.enqueue({
        tone: 'Success',
        title: 'Lesson completed',
        description: live ? 'Progress saved.' : 'Progress recorded locally.',
      });
  });
  useEffect(() => {
    visit();
  }, [id, view]);
  const [today] = useState(Date.now),
    [error, warn] = useState(false);
  const [pending, busy] = useState(false);
  const quizzes = activity.filter((a) => a.id.startsWith('q'));
  const average = quizzes.length
    ? Math.round(quizzes.reduce((sum, a) => sum + (a.score ?? 0), 0) / quizzes.length)
    : 0;
  const current = lessons.find((l) => l.id === id);
  const next =
    topicFor(recent[0] ?? '')?.lessons.find((l) => l.id === recent[0] && !done.includes(l.id)) ??
    topicFor(recent[0] ?? '')?.lessons.find((l) => !done.includes(l.id)) ??
    lessons.find((l) => !done.includes(l.id)) ??
    lessons[0];
  const m = topicFor(id || next?.id || '')!;
  const first = m?.lessons.find((l) => !done.includes(l.id)) ?? m?.lessons[0];
  const invalid = <Unavailable title="Learning resource unavailable" to="/learning" />;
  if (
    id &&
    (!m || !['module', 'lesson', 'quiz'].includes(view) || (view !== 'lesson' && id !== m.id))
  )
    return invalid;
  if (view === 'simulator' || (view === 'quiz' && id))
    return m ? exercise(m, view === 'simulator') : invalid;
  if (['topics', 'saved', 'recent'].includes(view)) return <Catalogue view={view} data={data} />;
  if (!m || !next || !first) return invalid;
  const pct = Math.round(
    (100 * m.lessons.filter((l) => done.includes(l.id)).length) / m.lessons.length,
  );
  if (view === 'module' && id)
    return (
      <>
        <ToastViewport toasts={toasts} />
        <Heading code="07.3" title={m.title} />
        <Panel title="Module overview">
          {m.difficulty} · {m.lessons.length} lessons · {m.lessons.length * 5} minutes
          <Meter label="Module progress" value={pct} />
          <Row>
            <Go primary to={resource(first.id)}>
              Continue learning
            </Go>
            <Go to={'/learning/quiz/' + id}>Take module quiz</Go>
            {!live && <Bookmark data={data} id={id} />}
          </Row>
        </Panel>
        <Panel title="Lessons">
          {m.lessons.map((l) => (
            <Row spread key={l.id}>
              <strong>
                {done.includes(l.id) ? '✓ ' : first === l ? '▶ ' : '○ '}
                {ui(l.name)} · 5 min
              </strong>
              <Go primary={first === l && !done.includes(l.id)} to={resource(l.id)}>
                {done.includes(l.id) ? 'Review' : first === l ? 'Continue' : 'Start'}
              </Go>
            </Row>
          ))}
        </Panel>
        <Note title="Learning objectives">
          {m.body} {m.tip}
        </Note>
        <Go to="/learning/topics">Explore topics</Go>
      </>
    );
  if (view === 'lesson' && current) {
    const special = !live && id === '0-2';
    async function complete() {
      if (!navigator.onLine) {
        warn(true);
        return;
      }
      const following = m.lessons[m.lessons.findIndex((l) => l.id === id) + 1];
      if (live) {
        busy(true);
        try {
          if (!done.includes(id)) await live.complete(id);
        } catch {
          warn(true);
          return;
        } finally {
          busy(false);
        }
      } else
        update(
          {
            activity: done.includes(id) ? activity : [...activity, { id, date: today, minutes: 5 }],
            recent: [id, ...recent.filter((v) => v !== id)],
          },
          done.includes(id)
            ? undefined
            : { channel: 4, title: 'Lesson complete', description: current!.name },
        );
      nav(resource(following?.id ?? m.id), { state: { completed: !done.includes(id) } });
    }
    return (
      <>
        <ToastViewport toasts={toasts} />
        <Heading code="07.4" title={current.name} />
        <div className="member-reader">
          <Panel title="Lesson contents">
            {m.lessons.map((l, i) => (
              <button
                key={l.id}
                className={l.id === id ? 'active' : ''}
                aria-current={l.id === id ? 'step' : undefined}
                onClick={() => nav(resource(l.id))}
              >
                {i + 1}. {l.name}
              </button>
            ))}
          </Panel>
          <Panel title={special ? 'What is a suspicious link?' : current.name}>
            {ui(
              special
                ? 'A suspicious link may lead to a fake website that requests personal information or payment details.'
                : current.reading,
            )}
            <Note tone="error" title="Suspicious example">
              {m.example}
            </Note>
            <strong>{ui('Warning signs')}</strong>
            <p>
              {special
                ? 'Unfamiliar domain · Misspelled company name · Unexpected login request · Threatening urgency'
                : m.body + ' Look for pressure, unexpected requests or a changed contact channel.'}
            </p>
            <Note tone="good" title="Legitimate example">
              An expected receipt with no request to enter credentials. Verify independently if
              unsure.
            </Note>
            <Note tone="good" title="Safety tip">
              {m.tip}
            </Note>
            <Row>
              <Bookmark data={data} id={id} />
              <Copy label="Share lesson" text={current.name + ' · ' + m.tip} />
            </Row>
          </Panel>
        </div>
        {error && <p role="alert">{ui('Could not save changes. Try again.')}</p>}
        <Row>
          <Button disabled={pending} onClick={complete}>
            {error
              ? 'Retry progress update'
              : done.includes(id)
                ? 'Continue learning'
                : 'Mark complete & continue'}
          </Button>
          {m.lessons.indexOf(current) > 0 && (
            <Go to={resource(m.lessons[m.lessons.indexOf(current) - 1].id)}>Previous lesson</Go>
          )}
          <Go to="/scan">Scan similar content</Go>
          <Go to={resource(m.id)}>Back to module</Go>
        </Row>
        <Meter label="Module progress" value={pct} />
      </>
    );
  }
  const stats = {
    'Lessons completed': done.length + '/' + lessons.length,
    'Quizzes completed': quizzes.length,
    'Average quiz score': average + '%',
  };
  if (view === 'progress') {
    const minutes = activity.reduce((n, a) => n + a.minutes, 0);
    const week = Array.from({ length: 7 }, (_, i) => daysAgo(today, 6 - i)).map((date) => ({
      name: new Date(date).toLocaleDateString('en', { weekday: 'short' }),
      value: activity
        .filter((a) => day(a.date) === day(date))
        .reduce((n, a) => n + (live ? 1 : a.minutes), 0),
    }));
    const peak = Math.max(...week.map((p) => p.value));
    const step = live ? Math.max(1, Math.ceil(peak / 4)) : Math.max(1, Math.ceil(peak / 20)) * 5;
    return (
      <>
        <Heading code="07.10" title="My learning progress" />
        <Stats
          items={{
            'Lessons completed': stats['Lessons completed'],
            'Quizzes completed': quizzes.length,
            ...(live
              ? { Achievements: Object.values(awards).filter(Boolean).length }
              : { 'Learning time': Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm' }),
            'Average score': average + '%',
          }}
        />
        <Panel title="Weekly learning activity">
          <p>
            {ui(
              live
                ? 'Completed activities · Last seven days'
                : 'Estimated learning minutes · Last seven days',
            )}
          </p>
          <div className="member-chart">
            <div aria-hidden="true" className="member-gridlines">
              {[4, 3, 2, 1, 0].map((n) => (
                <span key={n}>{n * step}</span>
              ))}
            </div>
            {week.map((p) => (
              <div key={p.name} className="member-bar">
                <strong>{p.value}</strong>
                <span
                  data-peak={p.value === peak}
                  style={{ height: (100 * p.value) / (4 * step) + '%' }}
                />
                <b>{p.name}</b>
              </div>
            ))}
          </div>
          <strong>
            {ui('Total')} · {week.reduce((n, a) => n + a.value, 0)}
            {live ? '' : ' min'}
          </strong>
        </Panel>
        <Panel title="Achievements">
          <div className="member-three learning-awards">
            {Object.entries(awards).map(([name, earned]) => (
              <Note key={name} title={name} tone={earned ? 'good' : 'info'}>
                {earned ? '✓ ' + ui('Earned') : ui('Locked')}
              </Note>
            ))}
          </div>
          <p>{ui('Learning milestones only. No professional certification.')}</p>
        </Panel>
        <Row>
          <Go primary to={resource(next.id)}>
            Continue learning
          </Go>
          <Go to="/learning/saved">Saved resources</Go>
        </Row>
      </>
    );
  }
  if (view) return invalid;
  return (
    <>
      <Heading
        code={activity.length ? '07.1' : '07.1A'}
        title={activity.length ? 'Learning Centre' : 'Welcome to the Learning Centre'}
      />
      {activity.length ? (
        <>
          <Stats items={{ ...stats, Achievements: Object.values(awards).filter(Boolean).length }} />
          <Panel title="Continue learning">
            <strong>{ui(next.name)}</strong>
            <p>
              {ui('Lesson')} {m.lessons.indexOf(next) + 1} {ui('of')} {m.lessons.length} ·{' '}
              {ui(m.title)}
            </p>
            <Meter label="Module completion" value={pct} />
            <Row>
              <Go primary to={resource(next.id)}>
                Continue learning
              </Go>
            </Row>
          </Panel>
        </>
      ) : (
        <>
          <div className="learning-start">
            <Panel title="Start your cybersecurity learning journey">
              {ui(
                'Learn to recognize warning signs, practice fictional examples and make safer decisions.',
              )}
              <Row>
                <Go primary to="/learning/topics">
                  Start learning
                </Go>
                <Go to="/learning/quiz/0">Take a beginner quiz</Go>
              </Row>
            </Panel>
          </div>
          <div className="member-three">
            <Panel title="Learn">{ui('Explore practical lessons')}</Panel>
            <Panel title="Practice">{ui('Try fictional scenarios')}</Panel>
            <Panel title="Stay safe">{ui('Apply protective habits')}</Panel>
          </div>
          <Note title="Your progress starts here" tone="good">
            {ui('Complete your first lesson to unlock milestones.')}
          </Note>
        </>
      )}
      <Row>
        <Go primary to="/learning/topics">
          Explore topics
        </Go>
        <Go to="/learning/quiz/0">Take a quiz</Go>
        <Go to="/learning/simulator">Practice simulator</Go>
        <Go to="/learning/progress">My progress</Go>
      </Row>
      <Panel title="Recommended for you">
        {['1-0', '3-0', '2-0']
          .flatMap((k) => lessons.filter((l) => l.id === k))
          .map((l) => (
            <Row spread key={l.id}>
              <strong>{l.name}</strong>
              <Go link to={resource(l.id)}>
                Open lesson
              </Go>
            </Row>
          ))}
        <Row>
          <Go to="/learning/saved">Saved resources</Go>
          <Go to="/learning/recent">Recently viewed</Go>
        </Row>
      </Panel>
      <Note title="Daily safety tip" tone="good">
        {ui(
          preferences.recommend ? m.tip : 'Verify unexpected requests through an official channel.',
        )}
      </Note>
      <ToastViewport toasts={toasts} />
    </>
  );
}
