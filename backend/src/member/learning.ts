import { z } from 'zod';
import { Schema, model } from 'mongoose';
import {
  modules,
  lessons,
  questions,
  scenarios,
  score,
  summarize,
} from '../../../frontend/src/pages/learning/content';
import { authenticated, parseInput, requireThat, state, limit, type Routes } from '../core';
import { options, owner, required, revision } from '../database';

const progress = new Schema(
  {
    version: revision,
    owner,
    item: required,
    saved: { type: Boolean, default: false },
    done: Date,
    score: { type: Number, min: 0, max: 100 },
  },
  options,
);
progress.index({ owner: 1, item: 1 }, { unique: true });
progress.index({ done: -1 });
export const Progress = model('LearningProgress', progress);
export const Lesson = model(
  'Lesson',
  new Schema(
    {
      version: revision,
      item: { ...required, unique: true },
      title: { ...required, maxLength: 160 },
      reading: { ...required, maxLength: 5000 },
      published: { type: Boolean, default: true },
    },
    options,
  ),
);
export async function seedLessons() {
  await Lesson.createIndexes();
  await Lesson.bulkWrite(
    lessons.map((l) => ({
      updateOne: {
        filter: { item: l.id },
        update: {
          $setOnInsert: { item: l.id, title: l.name, reading: l.reading, published: true },
        },
        upsert: true,
      },
    })),
  );
}
export const lessonId = z
  .string()
  .max(30)
  .refine((id) => lessons.some((l) => l.id === id));
const moduleId = z
  .string()
  .max(10)
  .refine((id) => modules.some((m) => m.id === id));
async function lesson(id: string) {
  const base = lessons.find((l) => l.id === id);
  const edit = await Lesson.findOne({ item: id });
  requireThat(base && (!edit || edit.published), 404, 'not_found');
  return edit ? { ...base, name: edit.title, reading: edit.reading } : base;
}
const bookmark = z.strictObject({ id: lessonId, saved: z.boolean() });
const answer = z.strictObject({ id: z.string().max(5), choice: z.number().int().min(0).max(3) });
const quizInput = z.strictObject({ moduleId, answers: z.array(answer).length(questions.length) });
const simulation = z.strictObject({
  decisions: z
    .array(
      answer.extend({
        choice: z.number().int().min(0).max(2),
        indicators: z.array(z.number().int().min(0).max(2)).max(3),
      }),
    )
    .length(scenarios.length),
});
function quiz(id: string) {
  const topic = modules.find((m) => m.id === id)!;
  return questions.map(([prompt, choices, correct, explanation], i) =>
    i || id === '0'
      ? {
          id: String(i),
          prompt,
          choices: choices.split('|'),
          correct: Number(correct),
          explanation,
        }
      : {
          id: '0',
          prompt: 'Which response best fits this example? ' + topic.example,
          choices: [topic.tip, 'Follow the request', 'Share a code', 'Pay first'],
          correct: 0,
          explanation: topic.body,
        },
  );
}
const choices = ['Likely genuine', 'Suspicious', 'Not sure'];
const exercises = scenarios.map(
  ([channel, from, text, decision, indicators, hits, explanation], i) => ({
    id: String(i),
    prompt: [channel, from, text].join(' · '),
    choices,
    indicators,
    correct: choices.indexOf(decision),
    hits,
    explanation,
  }),
);
type Exercise = { id: string; correct: number; explanation: string; hits?: readonly number[] };
async function grade(
  ownerId: string,
  item: string,
  items: Exercise[],
  answers: { id: string; choice: number; indicators?: number[] }[],
) {
  const feedback = items.map((question, i) => {
    const a = answers[i];
    requireThat(a.id === question.id, 422, 'answer_order');
    const selected = new Set(a.indicators);
    requireThat(selected.size === (a.indicators?.length ?? 0), 422, 'duplicate');
    return {
      id: a.id,
      correct: a.choice === question.correct,
      explanation: question.explanation,
      identified: question.hits?.filter((n) => selected.has(n)).length,
    };
  });
  const percent = score(
    answers.map((a) => a.choice),
    items.map((q) => q.correct),
  );
  await Progress.updateOne(
    { owner: ownerId, item },
    { $max: { score: percent }, $setOnInsert: { done: new Date() } },
    { upsert: true, runValidators: true },
  );
  return { score: percent, feedback };
}
export function learningRoutes({ add }: Routes) {
  add(
    'get',
    '/learning/modules',
    'Learning catalog',
    undefined,
    authenticated,
    async (_req, res) => {
      const edits = new Map((await Lesson.find().limit(lessons.length)).map((e) => [e.item, e]));
      res.json(
        modules.map((m) => ({
          ...m,
          lessons: m.lessons.flatMap((l) => {
            const e = edits.get(l.id);
            return !e ? [l] : e.published ? [{ ...l, name: e.title, reading: e.reading }] : [];
          }),
        })),
      );
    },
  );
  add(
    'get',
    '/learning/lessons/:id',
    'Lesson detail',
    undefined,
    authenticated,
    async (req, res) => {
      res.json(await lesson(parseInput(lessonId, req.params.id)));
    },
  );
  add('get', '/learning/bookmarks', 'Saved lessons', undefined, authenticated, async (req, res) => {
    res.json((await Progress.find({ owner: state(req).user._id, saved: true })).map((r) => r.item));
  });
  add(
    'post',
    '/learning/bookmarks',
    'Save or remove lesson',
    bookmark,
    authenticated,
    async (req, res) => {
      const { id, saved } = parseInput(bookmark, req.body);
      if (saved) await lesson(id);
      await Progress.updateOne(
        { owner: state(req).user._id, item: id },
        { $set: { saved } },
        { upsert: true },
      );
      res.sendStatus(204);
    },
  );
  add(
    'post',
    '/learning/lessons/:id/complete',
    'Mark a lesson completed once',
    undefined,
    authenticated,
    async (req, res) => {
      const { id } = await lesson(parseInput(lessonId, req.params.id));
      const row = await Progress.findOneAndUpdate(
        { owner: state(req).user._id, item: id },
        { $min: { done: new Date() } },
        { upsert: true, returnDocument: 'after' },
      );
      res.json({ id, date: row!.done!.getTime(), minutes: 0 });
    },
  );
  add(
    'get',
    '/learning/progress',
    'Own completion and awards',
    undefined,
    authenticated,
    async (req, res) => {
      const rows = await Progress.find({
        owner: state(req).user._id,
        done: { $exists: true },
      }).sort('-done');
      const activity = rows.map((r) => ({
        id: r.item,
        date: r.done!.getTime(),
        minutes: 0,
        score: r.score ?? undefined,
      }));
      res.json({ activity, achievements: summarize(activity).awards });
    },
  );
  add('get', '/learning/quiz/:id', 'Module questions', undefined, authenticated, (req, res) => {
    res.json(
      quiz(parseInput(moduleId, req.params.id)).map(({ id, prompt, choices }) => ({
        id,
        prompt,
        choices,
      })),
    );
  });
  add(
    'post',
    '/learning/quiz',
    'Grade a complete quiz',
    quizInput,
    authenticated,
    limit(10),
    async (req, res) => {
      const data = parseInput(quizInput, req.body);
      res.json(
        await grade(state(req).user.id, 'q' + data.moduleId, quiz(data.moduleId), data.answers),
      );
    },
  );
  add(
    'get',
    '/learning/simulation',
    'Awareness scenarios',
    undefined,
    authenticated,
    (_req, res) => {
      res.json(
        exercises.map(({ id, prompt, choices, indicators }) => ({
          id,
          prompt,
          choices,
          indicators,
        })),
      );
    },
  );
  add(
    'post',
    '/learning/simulation',
    'Grade decisions',
    simulation,
    authenticated,
    limit(10),
    async (req, res) => {
      res.json(
        await grade(
          state(req).user.id,
          'sim',
          exercises,
          parseInput(simulation, req.body).decisions,
        ),
      );
    },
  );
}
