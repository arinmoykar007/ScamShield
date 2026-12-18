import { useState } from 'react';
import { useLocation, useSearchParams, Navigate } from 'react-router-dom';
import { z } from 'zod';
import { LearningView } from '../pages/learning/LearningView';
import { PracticeView } from '../pages/learning/PracticeView';
import { id, str, num, bool, change } from '../services/live';
import { Resource } from './Controls';

const lesson = z.object({ id, name: str, reading: str, index: num });
const catalog = z.array(
  z.object({
    id,
    title: str,
    body: str,
    example: str,
    tip: str,
    difficulty: str,
    lessons: lesson.array(),
  }),
);
const progress = z.object({
  activity: z.array(z.object({ id, date: num, minutes: num, score: num.optional() })),
  achievements: z.record(str, bool),
});
const bookmarks = id.array();
const questions = z
  .array(
    z.object({ id, prompt: str, choices: str.array().min(2), indicators: str.array().optional() }),
  )
  .min(1);
const grade = z.object({
  score: num.int().min(0).max(100),
  feedback: z.array(z.object({ id, correct: bool, explanation: str, identified: num.optional() })),
});

function Library({
  modules,
  history,
  bookmarked,
  view,
  item,
}: {
  modules: z.infer<typeof catalog>;
  history: z.infer<typeof progress>;
  bookmarked: string[];
  view: string;
  item: string;
}) {
  const [saved, setSaved] = useState(bookmarked);
  return (
    <LearningView
      view={view}
      id={item}
      data={{
        modules,
        activity: history.activity,
        awards: history.achievements,
        saved,
        live: {
          async bookmark(id, value) {
            await change('learning/bookmarks', { id, saved: value });
            setSaved((old) =>
              value ? [id, ...old.filter((k) => k !== id)] : old.filter((k) => k !== id),
            );
          },
          async complete(id) {
            await change('learning/lessons/' + id + '/complete');
          },
        },
      }}
      exercise={(topic, simulation) => (
        <Resource
          path={simulation ? 'learning/simulation' : 'learning/quiz/' + topic.id}
          schema={questions}
        >
          {(items) => (
            <PracticeView
              live
              topic={topic}
              simulation={simulation}
              items={items}
              previous={
                history.activity.find((a) => a.id === (simulation ? 'sim' : 'q' + topic.id))?.score
              }
              grade={async (selected, signals) => {
                const answers = items.map((q, i) => ({
                  id: q.id,
                  choice: selected[i],
                  ...(simulation ? { indicators: signals[i] ?? [] } : {}),
                }));
                const result = grade.parse(
                  await change(
                    simulation ? 'learning/simulation' : 'learning/quiz',
                    simulation ? { decisions: answers } : { moduleId: topic.id, answers },
                  ),
                );
                if (
                  result.feedback.length !== items.length ||
                  result.feedback.some((f, i) => f.id !== items[i].id)
                )
                  throw Error('Invalid feedback');
                return result;
              }}
            />
          )}
        </Resource>
      )}
    />
  );
}

export default function Learning() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const quiz = id.safeParse(params.get('quiz')),
    lesson = id.safeParse(params.get('lesson'));
  if (quiz.success)
    return (
      <Navigate
        replace
        to={quiz.data === 'sim' ? '/learning/simulator' : '/learning/quiz/' + quiz.data}
      />
    );
  if (lesson.success) return <Navigate replace to={'/learning/lesson/' + lesson.data} />;
  const [, , view = '', item = ''] = pathname.split('/');
  return (
    <Resource path="learning/modules" schema={catalog}>
      {(modules) => (
        <Resource path="learning/progress" schema={progress}>
          {(history) => (
            <Resource path="learning/bookmarks" schema={bookmarks}>
              {(saved) => (
                <Library
                  modules={modules.filter((m) => m.lessons.length)}
                  history={history}
                  bookmarked={saved}
                  view={view}
                  item={item}
                />
              )}
            </Resource>
          )}
        </Resource>
      )}
    </Resource>
  );
}
