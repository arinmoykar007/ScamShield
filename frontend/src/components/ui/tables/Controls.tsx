import { ui, numberText } from '../../../locales/ui';
import { Button } from '../buttons';
import { SearchField, Select } from '../forms';
import { Icon } from '../../shared/brand/Icon';
import '../../shared/data/data.css';
import './tables.css';

export type Direction = 'ascending' | 'descending' | 'none';
export function Sort({
  direction,
  label = 'Sort',
  onSort,
  header = false,
}: {
  direction: Direction;
  label?: string;
  onSort: (next: Direction) => void;
  header?: boolean;
}) {
  const next = direction === 'ascending' ? 'descending' : 'ascending';
  return (
    <button
      type="button"
      className={header ? 'st-heading' : 'sd-control st-sort ss-type-body-small'}
      aria-label={label + ', ' + ui(next === 'ascending' ? 'sort ascending' : 'sort descending')}
      onClick={() => onSort(next)}
    >
      {label}
      {direction === 'none' ? (
        <Icon name="ArrowUpDown" size={16} />
      ) : (
        <span aria-hidden>{direction === 'ascending' ? '↑' : '↓'}</span>
      )}
    </button>
  );
}

export type Filters = { query: string; category: string };
export function TableToolbar({
  filters,
  categories,
  onChange,
  onApply,
}: {
  filters: Filters;
  categories: readonly string[];
  onChange: (filters: Filters) => void;
  onApply: () => void;
}) {
  return (
    <form
      className="st-toolbar sd-surface"
      onSubmit={(e) => {
        e.preventDefault();
        onApply();
      }}
    >
      <SearchField
        label="Search history"
        placeholder="Search by keyword"
        description="Search titles and scan descriptions."
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.target.value })}
        onSearchValue={(value) => {
          if (value === filters.query) onApply();
          else onChange({ ...filters, query: value });
        }}
      />
      <Select
        label="Scam category"
        placeholder="Choose a category"
        options={[
          { value: 'all', label: 'All categories' },
          ...categories.map((value) => ({ label: value, value })),
        ]}
        value={filters.category}
        onValueChange={(category) => onChange({ ...filters, category })}
      />
      <Button type="submit">Apply filters</Button>
    </form>
  );
}

export function PageControl({
  page,
  current,
  disabled,
  preview,
  onPage,
}: {
  page: number;
  current?: boolean;
  disabled?: boolean;
  preview?: 'Hover' | 'Focus';
  onPage: (page: number) => void;
}) {
  return (
    <button
      type="button"
      className="sd-control ss-type-body-small"
      aria-current={current ? 'page' : undefined}
      aria-label={ui('Page') + ' ' + numberText(page)}
      data-preview={preview}
      disabled={disabled}
      onClick={() => onPage(page)}
    >
      {numberText(page)}
    </button>
  );
}
export function Pagination({
  total,
  page,
  pageSize,
  onPage,
  noun = 'scans',
}: {
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  noun?: string;
}) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(last, Math.max(1, page));
  const pages = Array.from(
    new Set([
      1,
      Math.max(1, current - 1),
      current,
      Math.min(last, current + 1),
      last,
      ...(current === 1 && last >= 3 ? [3] : []),
      ...(current === last && last >= 3 ? [last - 2] : []),
    ]),
  ).sort((a, b) => a - b);
  return (
    <nav aria-label={ui('Pagination')} className="st-pagination sd-surface ss-type-body-small">
      <span role="status">
        {ui('Showing {{start}}–{{end}} of {{total}} {{noun}}', {
          start: numberText(total ? (current - 1) * pageSize + 1 : 0),
          end: numberText(Math.min(total, current * pageSize)),
          total: numberText(total),
          noun: ui(total === 1 ? noun.replace(/s$/, '') : noun),
        })}
      </span>
      <div>
        <button type="button" disabled={current <= 1} onClick={() => onPage(current - 1)}>
          {ui('Previous')}
        </button>
        {pages.map((n, i) => (
          <span key={n}>
            {n - pages[i - 1] > 1 && <span aria-hidden>…</span>}
            <PageControl page={n} disabled={!total} current={n === current} onPage={onPage} />
          </span>
        ))}
        <button type="button" disabled={current >= last} onClick={() => onPage(current + 1)}>
          {ui('Next')}
        </button>
      </div>
    </nav>
  );
}
