import './data.css';
const messages = {
  Loading: ['Loading data…', 'Please wait while data is retrieved.'],
  Empty: ['No scans yet', 'Your scan activity will appear here.'],
  NoResults: ['No matching results', 'Change or clear your filters.'],
  Error: ['Unable to load data', 'Try again. Existing data may be unavailable.'],
};
export type DataStatus = keyof typeof messages;
export function SkeletonLines() {
  return (
    <>
      <span aria-hidden />
      <span aria-hidden />
    </>
  );
}
export function DataState({
  state,
  title,
  description,
}: {
  state: DataStatus;
  title?: string;
  description?: string;
}) {
  const [heading, body] = messages[state];
  return (
    <div
      className="sd-surface sd-state"
      role={state === 'Error' ? 'alert' : 'status'}
      aria-busy={state === 'Loading'}
    >
      <h3 className="ss-type-heading-h4">{title ?? heading}</h3>
      <p className="ss-type-body-small text-ss-text-secondary">{description ?? body}</p>
      {state === 'Loading' && <SkeletonLines />}
    </div>
  );
}
