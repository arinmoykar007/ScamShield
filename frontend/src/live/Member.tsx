import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { ui } from '../locales/ui';
import { categories, platforms } from '../pages/member/model';
import { Panel, Heading, Go, Stats, Row, Note } from '../pages/member/Shared';
import { str, num, bool, id, change, page } from '../services/live';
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
  const scan = id.safeParse(params.get('scan'));
  return (
    <>
      <Heading
        code="06"
        title={report ? 'Report a scam' : 'Community reports'}
        description="Private tracking and anonymous, moderated community summaries."
      />
      <Row>
        <Go to="/community">Community reports</Go>
        <Go primary to="/report">
          Report a scam
        </Go>
      </Row>
      {report ? (
        <Resource path="reports" schema={reports} query={{ page: p }}>
          {(d, reload) => (
            <>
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
                    Remove names, contacts, credentials and original messages. Staff review private
                    reports. No external complaint is filed.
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
              <Panel title="My reports">
                {d.items.map((r) => (
                  <Row key={r.id} spread>
                    <strong>{r.title}</strong>
                    {r.status} · {new Date(r.date).toLocaleDateString()}
                  </Row>
                ))}
                <Pager data={d} go={go} />
              </Panel>
            </>
          )}
        </Resource>
      ) : (
        <>
          <Resource path="community/insights" schema={insights}>
            {(d) => (
              <Panel title="Community insights">
                <p>Last 7 days · {d.activity.reduce((a, b) => a + b.count, 0)} reports</p>
                <Stats items={d.categories} />
              </Panel>
            )}
          </Resource>
          <Resource path="community" schema={posts} query={{ page: p }}>
            {(d) => (
              <>
                {d.items.map((r) => (
                  <Panel key={r.id} title={r.title}>
                    {r.platform} · {r.date}
                    <p>{r.description}</p>
                  </Panel>
                ))}
                <Pager data={d} go={go} />
              </>
            )}
          </Resource>
          <Note title="Privacy">
            Only moderated category and platform summaries appear here. Reports are unverified.
          </Note>
        </>
      )}
    </>
  );
}
const lesson = z.object({ id, name: str, reading: str });
const catalog = z.array(z.object({ id, title: str, body: str, lessons: lesson.array() }));
const progress = z.object({
  activity: z.array(z.object({ id, score: num.optional() })),
  achievements: z.record(str, bool),
});
const bookmarks = id.array();
const questions = z.array(
  z.object({ id, prompt: str, choices: str.array(), indicators: str.array().optional() }),
);
const grade = z.object({
  score: num,
  feedback: z.array(z.object({ id, correct: bool, explanation: str, identified: num.optional() })),
});
function Exercise({ moduleId }: { moduleId: string }) {
  const [result, set] = useState<z.infer<typeof grade>>();
  const sim = moduleId === 'sim';
  return result ? (
    <Panel title="Results">
      <strong>{result.score}%</strong>
      {result.feedback.map((f) => (
        <p key={f.id}>
          {f.correct ? '✓' : '×'} {ui(f.explanation)}{' '}
          {f.identified !== undefined ? '· Indicators identified ' + f.identified : ''}
        </p>
      ))}
      <Go to="/learning">Learning centre</Go>
    </Panel>
  ) : (
    <Resource path={sim ? 'learning/simulation' : 'learning/quiz/' + moduleId} schema={questions}>
      {(data) => (
        <Panel title={sim ? 'Scam simulator' : 'Quiz'}>
          <Task
            title="Submit answers"
            submit={async (v) => {
              const answers = data.map((q) => ({
                id: q.id,
                choice: Number(v[q.id]),
                ...(sim
                  ? {
                      indicators:
                        q.indicators?.flatMap((_, i) => (v[q.id + '-' + i] ? [i] : [])) ?? [],
                    }
                  : {}),
              }));
              set(
                grade.parse(
                  await change(
                    sim ? 'learning/simulation' : 'learning/quiz',
                    sim ? { decisions: answers } : { moduleId, answers },
                  ),
                ),
              );
            }}
          >
            {data.map((q) => (
              <fieldset key={q.id}>
                <legend>{ui(q.prompt)}</legend>
                {q.choices.map((c, i) => (
                  <label key={i}>
                    <input required type="radio" value={i} name={q.id} /> {ui(c)}
                  </label>
                ))}
                {q.indicators?.map((s, i) => (
                  <Field key={i} label={s} name={q.id + '-' + i} type="checkbox" />
                ))}
              </fieldset>
            ))}
          </Task>
        </Panel>
      )}
    </Resource>
  );
}
function Learning() {
  const [params] = useSearchParams();
  const exercise = id.safeParse(params.get('quiz')),
    selected = id.safeParse(params.get('lesson'));
  if (exercise.success) return <Exercise key={exercise.data} moduleId={exercise.data} />;
  return (
    <>
      <Heading code="07" title="Learning centre" />
      <Resource path="learning/progress" schema={progress}>
        {(p, update) => (
          <Resource path="learning/bookmarks" schema={bookmarks}>
            {(saved, reload) => {
              if (selected.success)
                return (
                  <Resource path={'learning/lessons/' + selected.data} schema={lesson}>
                    {(l) => (
                      <Panel title={l.name}>
                        <p>{ui(l.reading)}</p>
                        <Row>
                          <Task
                            title={saved.includes(l.id) ? 'Remove bookmark' : 'Bookmark'}
                            submit={async () => {
                              await change('learning/bookmarks', {
                                id: l.id,
                                saved: !saved.includes(l.id),
                              });
                              reload();
                            }}
                          />
                          {p.activity.some((a) => a.id === l.id) ? (
                            'Completed'
                          ) : (
                            <Task
                              title="Complete lesson"
                              submit={async () => {
                                await change('learning/lessons/' + l.id + '/complete');
                                update();
                              }}
                            />
                          )}
                          <Go to="/learning">Learning centre</Go>
                        </Row>
                      </Panel>
                    )}
                  </Resource>
                );
              return (
                <>
                  <Panel title="Achievements">
                    <p>
                      {p.activity.length} completed · {saved.length} bookmarked
                    </p>
                    <Row>
                      {Object.entries(p.achievements)
                        .filter(([, v]) => v)
                        .map(([k]) => (
                          <strong key={k}>{ui(k)}</strong>
                        ))}
                      <Go primary to="/learning?quiz=sim">
                        Scam simulator
                      </Go>
                    </Row>
                  </Panel>
                  <Resource path="learning/modules" schema={catalog}>
                    {(data) => (
                      <div className="scan-pair">
                        {data.map((m) => (
                          <Panel key={m.id} title={m.title}>
                            <p>{ui(m.body)}</p>
                            {m.lessons.map((l) => (
                              <Go link key={l.id} to={'/learning?lesson=' + l.id}>
                                {(saved.includes(l.id) ? '★ ' : '') +
                                  (p.activity.some((a) => a.id === l.id) ? '✓ ' : '') +
                                  ui(l.name)}
                              </Go>
                            ))}
                            <Go to={'/learning?quiz=' + m.id}>Start quiz</Go>
                          </Panel>
                        ))}
                      </div>
                    )}
                  </Resource>
                </>
              );
            }}
          </Resource>
        )}
      </Resource>
    </>
  );
}
export default function Member() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/learning')) return <Learning />;
  if (pathname.startsWith('/settings') || pathname.startsWith('/profile')) return <Settings />;
  return <Community report={pathname.startsWith('/report')} />;
}
