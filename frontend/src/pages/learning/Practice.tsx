import { PracticeView } from './PracticeView';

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
  const { activity, update } = useMember();
  const id = simulation ? 'sim' : 'q' + topic.id;
  const previous = activity.find((a) => a.id === id);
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
  const items = simulation
    ? scenarios.map(([channel, sender, message], i) => ({
        id: String(i),
        prompt: [channel, sender, message].join(' · '),
        choices: decisions,
        indicators: [...scenarios[i][4]],
      }))
    : quiz.map(([prompt, options], i) => ({ id: String(i), prompt, choices: options.split('|') }));
  return (
    <PracticeView
      topic={topic}
      simulation={simulation}
      items={items}
      previous={previous?.score}
      grade={(answers, signals, duration) => {
        const percent = score(answers, correct);
        const history = activity.map((a) =>
          a.id === id ? { id: 'practice', date: a.date, minutes: a.minutes } : a,
        );
        update({
          activity: [
            ...history,
            {
              id,
              date: Date.now(),
              minutes: Math.max(1, Math.ceil(duration / 60)),
              score: Math.max(previous?.score ?? 0, percent),
            },
          ],
        });
        return {
          score: percent,
          feedback: correct.map((choice, i) => ({
            id: String(i),
            correct: answers[i] === choice,
            expected: choice,
            explanation: simulation ? scenarios[i][6] : quiz[i][3],
            signs: simulation ? [...scenarios[i][5]] : undefined,
            identified: simulation
              ? scenarios[i][5].filter((n) => signals[i]?.includes(n)).length
              : undefined,
          })),
        };
      }}
    />
  );
}
