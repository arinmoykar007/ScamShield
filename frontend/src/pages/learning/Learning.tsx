import { useMember } from '../member/useMember';
import { modules, summarize } from './content';
import { Practice } from './Practice';
import { LearningView } from './LearningView';

export function Learning({ view, id }: { view: string; id: string }) {
  const { activity, saved } = useMember();
  return (
    <LearningView
      view={view}
      id={id}
      data={{ modules, activity, saved, awards: summarize(activity).awards }}
      exercise={(topic, simulation) => <Practice topic={topic} simulation={simulation} />}
    />
  );
}
