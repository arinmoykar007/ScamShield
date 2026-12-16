import { Icon } from '../brand/Icon';
import { presentation, riskFor, type Severity, type Score } from './risk';
import './indicators.css';

type Size = 'Default' | 'Compact';
export type Tone = 'Neutral' | 'Information' | 'Success' | 'Warning' | 'Danger';
function Badge({
  tone,
  label,
  size = 'Default',
  icon,
}: {
  tone: Tone | Severity;
  label: string;
  size?: Size;
  icon?: (typeof presentation)[Severity]['icon'];
}) {
  const small = size === 'Compact';
  return (
    <span
      className={'ss-badge ' + (small ? 'ss-type-label-small' : 'ss-type-label-default')}
      data-tone={tone}
      data-size={size}
      data-risk={!!icon}
    >
      <span className="text-[var(--ss-color-slate-900)]">
        <Icon name={icon ?? 'Clock'} size={small ? 16 : 20} />
      </span>
      <span>{label}</span>
    </span>
  );
}
export function RiskBadge({
  severity,
  size,
  label = severity + ' risk',
}: {
  severity: Severity;
  size?: Size;
  label?: string;
}) {
  return <Badge tone={severity} size={size} label={label} icon={presentation[severity].icon} />;
}
export function StatusBadge(props: { tone: Tone; label: string; size?: Size }) {
  return <Badge {...props} />;
}
export function EvidenceHighlight({
  treatment,
  text,
}: {
  treatment: 'Neutral' | 'Moderate' | 'High' | 'Critical' | 'Selected';
  text: string;
}) {
  return (
    <mark className="ss-highlight ss-type-label-small" data-tone={treatment}>
      {text}
    </mark>
  );
}

export function RiskScore({
  score: value,
  size = 'Default',
  inline = false,
}: Score & { size?: Size | 'Large'; inline?: boolean }) {
  const { score, label, description } = riskFor(value);
  const metric = {
    Compact: 'ss-type-heading-h3',
    Default: 'ss-type-data-metric',
    Large: 'ss-type-display-small',
  };
  return (
    <div className="ss-risk ss-score" data-inline={inline}>
      <div className="flex items-center gap-[var(--ss-space-16)]">
        <span className={metric[size]}>{score ?? 'N/A'}</span>
        {score !== null && (
          <span className="ss-type-label-small text-ss-text-secondary">/ 100</span>
        )}
        {!inline && <Icon name="Info" size={16} />}
      </div>
      {!inline && (
        <>
          <span className="ss-type-label-default">{label}</span>
          <span className="ss-type-body-small text-ss-text-secondary">{description}</span>
        </>
      )}
    </div>
  );
}

function Scale() {
  return (
    <div aria-hidden className="ss-scale ss-type-caption-default text-ss-text-secondary">
      <span>0</span>
      <span>100</span>
    </div>
  );
}
function meter(score: number | null, label: string) {
  return score === null
    ? {}
    : {
        role: 'meter',
        'aria-label': 'Risk score',
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': score,
        'aria-valuetext': score + ' out of 100, ' + label,
      };
}
export function RiskGauge({ score: value }: Score) {
  const { score, label, description, severity } = riskFor(value);
  const angle = score === null ? 0 : (score * Math.PI) / 100;
  return (
    <div className="ss-risk ss-gauge" data-tone={severity}>
      <div className="ss-drawing" {...meter(score, label)}>
        <svg aria-hidden viewBox="0 0 172 100" fill="none" strokeWidth="10" strokeLinecap="round">
          <path d="M10 84 A76 76 0 0 1 162 84" stroke="var(--ss-color-slate-200)" />
          {score !== null && score > 0 && (
            <path
              stroke="currentColor"
              d={`M10 84 A76 76 0 0 1 ${86 - 76 * Math.cos(angle)} ${84 - 76 * Math.sin(angle)}`}
            />
          )}
        </svg>
        <div className="ss-readout">
          <div className="ss-type-data-metric text-[var(--ss-color-slate-900)]">
            {score ?? 'N/A'}
          </div>
          <div className="ss-type-caption-default text-ss-text-secondary">
            {score === null ? 'No score available' : 'out of 100'}
          </div>
        </div>
      </div>
      <Scale />
      <span className="ss-type-label-default">{label}</span>
      <span className="ss-type-body-small text-ss-text-secondary">{description}</span>
    </div>
  );
}
export function RiskProgressBar({
  score: value,
  size = 'Default',
  embedded = false,
}: Score & { size?: Size; embedded?: boolean }) {
  const { score, label, severity } = riskFor(value);
  return (
    <div
      className="ss-risk ss-progress"
      data-tone={severity}
      data-size={size}
      data-embedded={embedded}
      {...meter(score, label)}
    >
      <div
        className={
          'ss-scale ' + (size === 'Compact' ? 'ss-type-label-small' : 'ss-type-label-default')
        }
      >
        <span>{label}</span>
        <span className="ss-type-label-small text-ss-text-secondary">
          {score === null ? 'N/A' : score + ' / 100'}
        </span>
      </div>
      {score === null ? (
        <svg className="ss-track" aria-hidden>
          <rect
            width="100%"
            height="100%"
            rx="9999"
            fill="none"
            stroke="var(--ss-color-slate-500)"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
        </svg>
      ) : (
        <div className="ss-track">{score > 0 && <div style={{ width: score + '%' }} />}</div>
      )}
      {(!embedded || score !== null) && <Scale />}
    </div>
  );
}
