import { useState } from 'react';
import { TableToolbar, type Filters } from './Controls';
import { DataTable } from './DataTable';
import {
  columns,
  scanColumns,
  type Records,
  type Scan,
  type Rule,
  type Report,
} from './recordColumns';
export function ScanHistory({ rows, onAction, selected }: Records<Scan>) {
  const [filters, change] = useState<Filters>({ query: '', category: '' });
  const [applied, apply] = useState(filters);
  const needle = applied.query.trim().toLocaleLowerCase();
  const matches = rows.filter(
    (r) =>
      (!applied.category || applied.category === 'all' || r.category === applied.category) &&
      [r.id, r.type, r.description, r.category, r.status].some((s) =>
        s.toLocaleLowerCase().includes(needle),
      ),
  );
  return (
    <div className="st-history">
      <TableToolbar
        filters={filters}
        categories={[...new Set(rows.map((r) => r.category))]}
        onChange={change}
        onApply={() => apply(filters)}
      />
      <DataTable
        key={JSON.stringify(applied)}
        rows={matches}
        label="Scan history"
        pageSize={5}
        columns={scanColumns(onAction)}
        selected={selected}
        state={rows.length && !matches.length ? 'NoResults' : undefined}
      />
    </div>
  );
}
export function Reports({ onAction, ...props }: Records<Report>) {
  return (
    <DataTable
      {...props}
      label="Reports"
      columns={columns<Report>(
        ['Report ID', 'Category', 'Submitted', 'Priority', 'Moderation', 'Action'],
        (r) => r.category,
        { value: (r) => r.priority, cell: (r) => r.priority },
        onAction,
      )}
    />
  );
}
export function Rules({ onAction, ...props }: Records<Rule>) {
  return (
    <DataTable
      {...props}
      label="Rules"
      columns={columns<Rule>(
        ['Rule ID', 'Indicator', 'Updated', 'Weight', 'Status', 'Action'],
        (r) => r.indicator,
        { value: (r) => r.weight, cell: (r) => r.weight },
        onAction,
      )}
    />
  );
}
