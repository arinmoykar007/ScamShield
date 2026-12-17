import { ui } from '../../../locales/ui';
import {
  RiskBadge,
  RiskGauge,
  RiskProgressBar,
  RiskScore,
  EvidenceHighlight,
} from '../../shared/risk/Indicators';
import { riskFor, type Score } from '../../shared/risk/risk';
import { Button, IconButton } from '../buttons';
import { LanguageSelect, Checkbox } from '../forms';
import type { IconName } from '../../shared/brand/icons';
import { Icon } from '../../shared/brand/Icon';
import { Card, CardHeader, Actions } from './Cards';

type Header = { title: string; meta: string };
export function ScanResultCard({
  score,
  title,
  meta,
  summary,
  onEvidence,
  onCopy,
  showGauge = false,
}: Header &
  Score & { summary: string; onEvidence: () => void; onCopy: () => void; showGauge?: boolean }) {
  return (
    <Card>
      <CardHeader title={title} meta={meta} icon="MessageSquare" />
      <div className="ss-card-row flex-wrap" data-large>
        <RiskBadge severity={riskFor(score).severity} size="Compact" />
        <RiskScore size="Compact" score={score} inline />
      </div>
      <RiskProgressBar score={score} embedded />
      {showGauge && <RiskGauge score={score} />}
      <p className="text-ss-text-secondary">{summary}</p>
      <Actions>
        <Button size="small" onClick={onEvidence}>
          View evidence
        </Button>
        <Button size="small" appearance="secondary" onClick={onCopy}>
          Copy summary
        </Button>
      </Actions>
    </Card>
  );
}

export function ScanHistoryCard({
  score: value,
  title,
  meta,
  preview,
  onView,
  density,
}: Header & Score & { preview: string; onView: () => void; density: 'Compact' | 'Default' }) {
  const { score, severity } = riskFor(value);
  return (
    <Card density={density}>
      <CardHeader
        title={title}
        meta={meta}
        icon="MessageSquare"
        action={
          <IconButton
            icon="ChevronRight"
            size="small"
            appearance="ghost"
            aria-label="View scan details"
            onClick={onView}
          />
        }
      />
      <Actions>
        <RiskBadge severity={severity} size="Compact" />
        <span className="ss-type-label-small text-ss-text-secondary">
          {score === null ? 'N/A' : score + ' / 100'}
        </span>
      </Actions>
      <p className="text-ss-text-secondary">{preview}</p>
    </Card>
  );
}

export function EvidenceCard({
  title,
  meta,
  severity,
  phrase,
  interpretation,
  recommendation,
}: Header & {
  severity: 'Moderate' | 'High' | 'Critical';
  phrase: string;
  interpretation: string;
  recommendation: string;
}) {
  return (
    <Card>
      <CardHeader title={title} meta={meta} icon="ScanText" />
      <RiskBadge severity={severity} size="Compact" />
      <EvidenceHighlight treatment={severity} text={phrase} />
      <p className="text-ss-text-secondary">{interpretation}</p>
      <p className="ss-type-label-small text-ss-text-secondary">{recommendation}</p>
    </Card>
  );
}

type Language = 'en' | 'hi' | 'bn';
const languageStyles = {
  en: 'ss-type-body-default',
  hi: 'ss-type-multilingual-hindi-body',
  bn: 'ss-type-multilingual-bengali-body',
};
type Explanation = Header & {
  language: Language;
  onLanguage: (language: Language) => void;
  state: 'Ready' | 'Loading' | 'Unavailable';
  text: string;
  references: string;
  limitation: string;
  onRegenerate: () => void;
  onCopy: () => void;
  onHelpful: () => void;
};
export function AIExplanationCard({
  language,
  onLanguage,
  title,
  meta,
  state,
  text,
  references,
  limitation,
  onRegenerate,
  onCopy,
  onHelpful,
}: Explanation) {
  return (
    <Card>
      <CardHeader title={title} meta={meta} icon="Sparkles" />
      <LanguageSelect
        value={language}
        disabled={state === 'Loading'}
        onValueChange={(value) => {
          if (value === 'hi' || value === 'bn' || value === 'en') onLanguage(value);
        }}
      />
      <p
        className={languageStyles[language]}
        lang={language}
        role="status"
        aria-busy={state === 'Loading'}
      >
        {text}
      </p>
      <p className="ss-type-caption-default text-ss-text-secondary">{references}</p>
      <Actions>
        <Button
          size="small"
          appearance="secondary"
          disabled={state === 'Loading'}
          onClick={onRegenerate}
        >
          Regenerate
        </Button>
        <Button size="small" appearance="ghost" disabled={state !== 'Ready'} onClick={onCopy}>
          Copy
        </Button>
        <Button size="small" appearance="ghost" disabled={state !== 'Ready'} onClick={onHelpful}>
          Helpful
        </Button>
      </Actions>
      <p className="ss-type-caption-default text-ss-text-secondary">{limitation}</p>
    </Card>
  );
}

export type SafetyItem = {
  id: string;
  icon: IconName;
  label: string;
  description: string;
  priority?: string;
  disabled?: boolean;
  onSupport?: () => void;
};
export function SafetyActionCard({
  item,
  checked,
  onChange,
}: {
  item: SafetyItem;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Card density="Compact" completed={checked}>
      <div className="ss-card-row">
        <Icon name={item.icon} />
        <Checkbox
          label={item.label}
          checked={checked}
          onChange={(e) => onChange(e.currentTarget.checked)}
          disabled={item.disabled}
        />
      </div>
      <p className="text-ss-text-secondary">{item.description}</p>
      {item.priority && (
        <p className="ss-type-label-small text-ss-text-secondary">{item.priority}</p>
      )}
      {item.onSupport && (
        <Button
          size="small"
          appearance="secondary"
          disabled={item.disabled}
          onClick={item.onSupport}
        >
          Find official support
        </Button>
      )}
    </Card>
  );
}
export function SafetyPlanCard({
  title,
  meta,
  items,
  completed,
  onChange,
}: Header & { items: SafetyItem[]; completed: string[]; onChange: (ids: string[]) => void }) {
  const count = items.filter((item) => completed.includes(item.id)).length;
  return (
    <Card>
      <CardHeader title={title} meta={meta} icon="ListChecks" />
      <p role="status" className="ss-type-label-default text-[var(--ss-color-green-800)]">
        {count} {ui('of')} {items.length} actions completed
      </p>
      <div className="ss-track text-[var(--ss-color-green-800)]" aria-hidden>
        <div style={{ width: items.length ? (count / items.length) * 100 + '%' : 0 }} />
      </div>
      {items.map((item) => (
        <SafetyActionCard
          key={item.id}
          item={item}
          checked={completed.includes(item.id)}
          onChange={(next) =>
            onChange(next ? [...completed, item.id] : completed.filter((id) => id !== item.id))
          }
        />
      ))}
      <Button
        size="small"
        appearance="ghost"
        onClick={() =>
          onChange(items.filter((i) => i.disabled && completed.includes(i.id)).map((i) => i.id))
        }
      >
        Reset checklist
      </Button>
    </Card>
  );
}
