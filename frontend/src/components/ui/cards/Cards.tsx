import { useId, type ReactNode } from 'react';
import { Icon } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import { Illustration } from '../../shared/brand/Illustration';
import { Button } from '../buttons';
import './cards.css';

type Density = 'Default' | 'Compact' | 'Spacious';
type State = 'Default' | 'Disabled' | 'Loading' | 'Error';
export function Card({
  density = 'Default',
  state = 'Default',
  children,
  completed = false,
}: {
  density?: Density;
  state?: State;
  children: ReactNode;
  completed?: boolean;
}) {
  return (
    <article
      className="ss-card ss-type-body-small"
      data-density={density}
      data-state={state}
      data-completed={completed}
      aria-busy={state === 'Loading' || undefined}
      aria-disabled={state === 'Disabled' || undefined}
    >
      {children}
    </article>
  );
}

export function CardHeader({
  icon,
  title,
  meta,
  action,
  large = false,
}: {
  icon: IconName;
  title: string;
  meta?: string;
  action?: ReactNode;
  large?: boolean;
}) {
  return (
    <div className="ss-card-row" data-large={large}>
      <Icon name={icon} size={24} />
      <div className="ss-card-heading">
        <h3 className={large ? 'ss-type-heading-h3' : 'ss-type-heading-h4'}>{title}</h3>
        {meta && <p className="ss-type-caption-default text-ss-text-secondary">{meta}</p>}
      </div>
      {action}
    </div>
  );
}
export function Actions({ children }: { children: ReactNode }) {
  return <div className="ss-card-row flex-wrap">{children}</div>;
}

type BaseProps = { title: string; icon: IconName; description: string; body: string };
type Selection = {
  selected: boolean;
  onSelect: (next: boolean) => void;
  meta: string;
  status: string;
  disabled?: boolean;
};
type Disclosure = { expanded: boolean; onExpand: (next: boolean) => void; toggleLabel: string };
type Content = {
  meta?: string;
  status?: string;
  footer?: ReactNode;
  illustrated?: boolean;
  density?: Density;
  state?: State;
  trailing?: ReactNode;
};
export function BaseCard(props: BaseProps & (Selection | Disclosure | Content)) {
  const id = useId();
  const { title, icon, description, body } = props;
  if ('selected' in props)
    return (
      <button
        type="button"
        className="ss-card ss-type-body-small"
        aria-pressed={props.selected}
        disabled={props.disabled}
        onClick={() => props.onSelect(!props.selected)}
      >
        <span className="ss-card-row ss-type-heading-h3" data-large>
          <Icon name={icon} size={24} />
          {title}
        </span>
        <span className="text-ss-text-secondary">{description}</span>
        <span>{body}</span>
        <span className="ss-type-caption-default text-ss-text-secondary">{props.meta}</span>
        <span className="ss-type-label-small">{props.status}</span>
      </button>
    );
  if ('expanded' in props)
    return (
      <Card>
        <CardHeader icon={icon} title={title} large />
        <p className="text-ss-text-secondary">{description}</p>
        <div id={id} hidden={!props.expanded}>
          {body}
        </div>
        {props.expanded && <hr />}
        <Button
          size="small"
          appearance="secondary"
          aria-expanded={props.expanded}
          aria-controls={id}
          onClick={() => props.onExpand(!props.expanded)}
        >
          {props.toggleLabel}
        </Button>
      </Card>
    );
  return (
    <Card density={props.density} state={props.state}>
      <CardHeader icon={icon} title={title} large action={props.trailing} />
      {props.illustrated && <Illustration name="LowObservedRisk" alt="" />}
      <p className="text-ss-text-secondary">{description}</p>
      <p>{body}</p>
      {props.meta && <p className="ss-type-caption-default text-ss-text-secondary">{props.meta}</p>}
      {props.status && (
        <p className="ss-type-label-small" role="status">
          {props.status}
        </p>
      )}
      {props.footer && (
        <>
          <hr />
          <Actions>{props.footer}</Actions>
        </>
      )}
    </Card>
  );
}

type StatProps = {
  label: string;
  icon: IconName;
  value: string;
  description: string;
  comparison?: {
    direction: '↑' | '↓';
    change: string;
    period: string;
    meaning: 'Neutral' | 'Positive' | 'Warning' | 'Negative';
  };
};
export function StatCard({ label, value, description, icon, comparison }: StatProps) {
  return (
    <Card>
      <div className="ss-card-row">
        <Icon name={icon} />
        <span className="ss-type-label-default text-ss-text-secondary">{label}</span>
      </div>
      <p className="ss-type-data-metric">{value}</p>
      <p className="text-ss-text-secondary">{description}</p>
      {comparison && (
        <div
          className="ss-card-row ss-type-label-default flex-wrap"
          data-meaning={comparison.meaning}
        >
          <span className="sr-only">{comparison.meaning}</span>
          <span>{comparison.direction}</span>
          <span>{comparison.change}</span>
          <span className="ss-type-caption-default text-ss-text-secondary">
            {comparison.period}
          </span>
        </div>
      )}
    </Card>
  );
}
export function AdminSummaryCard(props: Omit<StatProps, 'comparison'>) {
  return <StatCard {...props} />;
}
export function QuickActionCard({
  title,
  description,
  icon,
  label,
  onClick,
  disabled,
}: {
  title: string;
  description: string;
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="ss-card ss-type-body-small"
      onClick={onClick}
      disabled={disabled}
    >
      <span className="flex justify-between gap-[var(--ss-space-16)]">
        <Icon name={icon} size={24} />
        <Icon name="ChevronRight" />
      </span>
      <span className="ss-type-heading-h3">{title}</span>
      <span className="text-ss-text-secondary">{description}</span>
      <span
        className={
          'ss-type-label-small ' +
          (disabled ? 'text-ss-text-secondary' : 'text-[var(--ss-color-blue-700)]')
        }
      >
        {label}
      </span>
    </button>
  );
}
