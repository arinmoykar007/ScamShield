import { RiskBadge, StatusBadge, type Tone } from '../../shared/risk/Indicators';
import { riskFor } from '../../shared/risk/risk';
import type { Column } from './DataTable';
type Entry = {
  id: string;
  date: string;
  status: string;
  tone: Tone;
  action: string;
  disabled?: boolean;
};
export type Scan = Entry & {
  type: string;
  category: string;
  description: string;
  score: number | null;
};
export type Report = Entry & { category: string; priority: string };
export type Rule = Entry & { indicator: string; weight: number };
export type Records<T> = { rows: readonly T[]; onAction: (row: T) => void; selected?: string };
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
export function columns<T extends Entry>(
  labels: string[],
  second: (row: T) => string,
  fourth: Pick<Column<T>, 'cell' | 'value'>,
  onAction: (row: T) => void,
): Column<T>[] {
  return [
    { key: 'id', header: labels[0], cell: (r) => r.id, value: (r) => r.id },
    { key: 'type', header: labels[1], cell: second, value: second },
    {
      key: 'date',
      header: labels[2],
      cell: (r) => dateFormat.format(new Date(r.date)),
      value: (r) => r.date,
    },
    { key: 'metric', header: labels[3], ...fourth },
    {
      key: 'status',
      header: labels[4],
      cell: (r) => <StatusBadge size="Compact" tone={r.tone} label={r.status} />,
      value: (r) => r.status,
    },
    {
      key: 'actions',
      header: labels[5],
      cell: (r) => (
        <button
          type="button"
          className="st-action"
          aria-label={r.action + ' ' + r.id}
          disabled={r.disabled}
          onClick={() => onAction(r)}
        >
          {r.action}
        </button>
      ),
    },
  ];
}
export function scanColumns(onAction: (row: Scan) => void, plain = false) {
  return columns<Scan>(
    ['Scan reference', 'Type', 'Date', 'Risk score', 'Status', 'Actions'],
    (r) => r.type,
    {
      value: (r) => riskFor(r.score).score,
      cell: (r) => {
        const { score, severity } = riskFor(r.score);
        if (plain) return score === null ? 'N/A' : score + ' / 100';
        return (
          <span className="st-score">
            <span>{score ?? 'N/A'}</span>
            <RiskBadge size="Compact" severity={severity} />
          </span>
        );
      },
    },
    onAction,
  ).map((c) => (plain && c.key === 'status' ? { ...c, cell: (r: Scan) => r.status } : c));
}
