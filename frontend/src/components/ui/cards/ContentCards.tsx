import { StatusBadge, type Tone } from '../../shared/risk/Indicators';
import { Illustration } from '../../shared/brand/Illustration';
import { Icon } from '../../shared/brand/Icon';
import { Button } from '../buttons';
import { Card, CardHeader, Actions } from './Cards';

const reputation = {
  'Reputation flagged': 'Danger',
  'No known reputation warning': 'Success',
  'Reputation unavailable': 'Danger',
  'Insufficient information': 'Neutral',
  'Invalid URL': 'Danger',
  'Partial reputation results': 'Warning',
} as const satisfies Record<string, Tone>;
type Reputation = {
  title: string;
  meta: string;
  result: keyof typeof reputation;
  defanged: string;
  domain: string;
  details: string;
  https: string;
  service: string;
  onCopy: () => void;
};
export function URLReputationCard({
  title,
  meta,
  result,
  defanged,
  domain,
  details,
  https,
  service,
  onCopy,
}: Reputation) {
  return (
    <Card>
      <CardHeader title={title} meta={meta} icon="Link" />
      <StatusBadge size="Compact" tone={reputation[result]} label={result} />
      <p className="ss-type-label-default">{defanged}</p>
      <p className="ss-type-caption-default text-ss-text-secondary">{domain}</p>
      <p>{details}</p>
      <p className="text-ss-text-secondary">{https}</p>
      <p className="ss-type-caption-default text-ss-text-secondary">{service}</p>
      <Button size="small" appearance="secondary" onClick={onCopy}>
        Copy defanged URL
      </Button>
    </Card>
  );
}

const moderation = {
  Submitted: ['Neutral', 'Submitted allegation'],
  Pending: ['Warning', 'Pending moderation'],
  Published: ['Success', 'Published · moderation approved'],
} as const;
type Report = {
  title: string;
  meta: string;
  state: keyof typeof moderation;
  allegation: string;
  author: string;
  evidence: string;
  helpful: string;
  onView: () => void;
};
export function CommunityReportCard({
  title,
  meta,
  state,
  allegation,
  author,
  evidence,
  helpful,
  onView,
}: Report) {
  const [tone, label] = moderation[state];
  return (
    <Card>
      <CardHeader title={title} meta={meta} icon="Flag" />
      <StatusBadge size="Compact" tone={tone} label={label} />
      <p>{allegation}</p>
      <p className="ss-type-caption-default text-ss-text-secondary">{author}</p>
      <p className="text-ss-text-secondary">{evidence}</p>
      <p className="ss-type-caption-default text-ss-text-secondary">{helpful}</p>
      <Button size="small" appearance="secondary" onClick={onView}>
        View report
      </Button>
    </Card>
  );
}
type Lesson = {
  category: string;
  title: string;
  description: string;
  duration: string;
  completion?: string;
  onStart: () => void;
};
function LessonCard({
  category,
  title,
  description,
  duration,
  completion,
  onStart,
  label,
}: Lesson & { label: string }) {
  return (
    <Card>
      <div className="ss-education">
        <Illustration name="Education" alt="" />
      </div>
      <p className="ss-type-button-small text-[var(--ss-color-blue-700)]">{category}</p>
      <h3 className="ss-type-heading-h3">{title}</h3>
      <p className="text-ss-text-secondary">{description}</p>
      <p className="ss-type-label-small text-ss-text-secondary">{duration}</p>
      {completion && (
        <p className="ss-type-label-small text-[var(--ss-color-green-800)]">{completion}</p>
      )}
      <Button size="small" appearance="secondary" onClick={onStart}>
        {label}
      </Button>
    </Card>
  );
}
export function LearningArticleCard(props: Lesson) {
  return <LessonCard {...props} label="Read article" />;
}
export function QuizCard(props: Lesson) {
  return <LessonCard {...props} label="Start quiz" />;
}

const services = {
  Operational: 'Success',
  Degraded: 'Warning',
  Unavailable: 'Danger',
  Unknown: 'Neutral',
} as const;
export function SystemStatusCard({
  title,
  status,
  description,
  updated,
}: {
  title: string;
  status: keyof typeof services;
  description: string;
  updated: string;
}) {
  return (
    <Card>
      <CardHeader title={title} icon="Server" />
      <StatusBadge size="Compact" tone={services[status]} label={status} />
      <p className="text-ss-text-secondary">{description}</p>
      <p className="ss-type-caption-default text-ss-text-secondary">{updated}</p>
    </Card>
  );
}

type StateProps = {
  title: string;
  description: string;
  primary: string;
  onPrimary: () => void;
  secondary?: { label: string; onClick: () => void };
};
function StateCard({
  title,
  description,
  primary,
  onPrimary,
  secondary,
  error,
}: StateProps & { error?: boolean }) {
  return (
    <Card>
      <Icon name={error ? 'OctagonAlert' : 'ScanLine'} size={24} />
      <h3 className="ss-type-heading-h4">{title}</h3>
      <p className="text-ss-text-secondary">{description}</p>
      <Actions>
        <Button size="small" onClick={onPrimary}>
          {primary}
        </Button>
        {secondary && (
          <Button size="small" appearance="ghost" onClick={secondary.onClick}>
            {secondary.label}
          </Button>
        )}
      </Actions>
    </Card>
  );
}
export function EmptyStateCard(props: StateProps) {
  return <StateCard {...props} />;
}
export function ErrorStateCard(props: StateProps) {
  return <StateCard {...props} error />;
}

type Pattern =
  | 'Statistic'
  | 'Scan result'
  | 'Evidence'
  | 'Community report'
  | 'Learning article'
  | 'AI explanation';
function Block({ width, height }: { width?: number; height: number }) {
  return <span className="ss-placeholder" style={{ width: width ?? '100%', height }} />;
}
export function SkeletonCard({ pattern, label }: { pattern: Pattern; label: string }) {
  return (
    <div role="status" className="ss-card">
      <span className="sr-only">{label}</span>
      {pattern === 'Learning article' && <Block height={96} />}
      <div className="ss-card-row">
        <Block width={24} height={24} />
        <Block width={144} height={16} />
      </div>
      {pattern === 'Statistic' ? (
        <>
          <Block width={64} height={32} />
          <Block width={120} height={12} />
        </>
      ) : (
        <>
          {pattern === 'AI explanation' ? (
            <Block height={32} />
          ) : (
            pattern !== 'Learning article' && <Block width={76} height={24} />
          )}
          <Block height={12} />
          <Block width={124} height={12} />
          {(pattern === 'Scan result' || pattern === 'AI explanation') && (
            <Block width={88} height={32} />
          )}
        </>
      )}
    </div>
  );
}
