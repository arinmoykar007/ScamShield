import { ui } from '../../../locales/ui';
import { Announcement } from './Announcement';
import { SkeletonLines } from '../../shared/data/DataState';
import { Button } from '../buttons';
import './feedback.css';

export type StateCopy = {
  title: string;
  description: string;
  lang?: string;
  tone: 'brand' | 'warning' | 'error' | 'success';
} & (
  | { kind: 'Loading' | 'Processing'; action?: never }
  | { kind: 'Empty' | 'Error' | 'Success'; action?: string }
);

export function SharedState({
  state,
  onAction,
  preview = false,
}: {
  state: StateCopy;
  onAction?: () => void;
  preview?: boolean;
}) {
  const { kind, tone, action, lang } = state;
  const title = ui(state.title),
    description = ui(state.description);
  const busy = kind === 'Processing' || kind === 'Loading';
  if (action && !preview && !onAction)
    throw new Error('An interactive state action needs a handler');
  return (
    <div inert={preview} className="sd-surface sd-state sf-state" lang={lang} data-tone={tone}>
      <div className="sf-copy">
        {!preview && <Announcement urgent={kind === 'Error'} text={title + ' ' + description} />}
        <h3 className="ss-type-heading-h3">{title}</h3>
        <p className="ss-type-body-small">{description}</p>
      </div>
      {busy && (
        <div className="sd-state sf-loading" aria-busy="true">
          {kind === 'Loading' ? (
            <SkeletonLines />
          ) : (
            <div className="sf-track" role="progressbar" aria-label={title}>
              <div />
            </div>
          )}
        </div>
      )}
      {action && <Button onClick={onAction}>{action}</Button>}
    </div>
  );
}
