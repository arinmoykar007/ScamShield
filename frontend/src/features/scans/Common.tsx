import { ui, numberText } from '../../locales/ui';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/shared/brand/Icon';
import { Button } from '../../components/ui/buttons';
import { RiskBadge } from '../../components/shared/risk/Indicators';
import { kinds, type Scan } from './analysis';
import { useScans } from './repository';
import type { ReactNode } from 'react';
const options = {
  Message: [
    'MessageSquare',
    'Review SMS or chat text',
    'Paste a suspicious SMS, chat or social media message.',
  ],
  Email: ['Mail', 'Check sender and content', 'Review sender details and email content.'],
  Screenshot: [
    'Image',
    'Review text from an image',
    'Choose a screenshot and enter text manually or try the simulated sample.',
  ],
  URL: [
    'Link',
    'Review address patterns',
    'Paste a suspicious address without opening it. No live reputation lookup.',
  ],
} as const;
export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="sd-surface scan-panel">
      {title && <h2 className="ss-type-heading-h3">{ui(title)}</h2>}
      {children}
    </section>
  );
}
export function Hint({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="sd-surface scan-hint">
      <Icon name="ShieldCheck" size={24} />
      <div>
        <strong className="ss-type-label-default">{ui(title)}</strong>
        <p>{typeof children === 'string' ? ui(children) : children}</p>
      </div>
    </aside>
  );
}
export function NewScan() {
  const navigate = useNavigate();
  const { patch } = useScans();
  return (
    <Button
      leadingIcon="Plus"
      onClick={() => {
        patch({ draft: undefined });
        navigate('/scan');
      }}
    >
      New scan
    </Button>
  );
}
export function Choices({ quick = false }: { quick?: boolean }) {
  const { patch } = useScans();
  const navigate = useNavigate();
  return (
    <div className={quick ? 'scan-four' : 'scan-pair'}>
      {kinds.map((kind) => {
        const [icon, short, detail] = options[kind];
        return (
          <button
            className="sd-surface scan-option"
            key={kind}
            onClick={() => {
              patch({ draft: { kind, text: '' } });
              navigate('/scan');
            }}
          >
            <span className="scan-icon">
              <Icon name={icon} size={24} />
            </span>
            <strong className="ss-type-heading-h3">{ui(kind)}</strong>
            <span>
              {ui(
                quick
                  ? short
                  : kind === 'Screenshot' && import.meta.env.MODE === 'live'
                    ? 'Extract and review text or enter it manually.'
                    : detail,
              )}
            </span>
            <span className="scan-arrow">
              <Icon name="ChevronRight" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
export function Metrics({
  rows,
  history = false,
  totals,
}: {
  rows: Scan[];
  history?: boolean;
  totals?: Record<string, number>;
}) {
  const count = (...labels: string[]) => rows.filter((r) => labels.includes(r.severity)).length;
  const metrics =
    totals ??
    (history
      ? {
          'Total scans': rows.length,
          'Low-risk scans': count('Low'),
          'Suspicious scans': count('Moderate', 'High', 'Critical'),
          'Bookmarked scans': rows.filter((r) => r.bookmarked).length,
        }
      : {
          'Total scans': rows.length,
          'Low risk': count('Low'),
          'Moderate risk': count('Moderate'),
          'High / critical': count('High', 'Critical'),
        });
  return (
    <div className="scan-four">
      {Object.entries(metrics).map(([name, value]) => (
        <div key={name} className="sd-surface scan-metric">
          {ui(name)}
          <strong className="ss-type-display-small">{numberText(value)}</strong>
        </div>
      ))}
    </div>
  );
}
export function Rating({ record: r }: { record: Pick<Scan, 'severity' | 'score'> }) {
  return (
    <RiskBadge
      severity={r.severity}
      size="Compact"
      label={ui(r.severity) + ' · ' + (r.score ?? 'N/A')}
    />
  );
}
export function View({ record }: { record: Scan }) {
  const { patch } = useScans();
  const navigate = useNavigate();
  return (
    <Button
      size="small"
      appearance="link"
      aria-label={ui('View') + ' ' + record.id}
      onClick={() => {
        patch({ current: record });
        navigate('/results');
      }}
    >
      View
    </Button>
  );
}
