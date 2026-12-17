import { ui } from '../../../locales/ui';
import { useState, type ReactNode } from 'react';
import { DataState, type DataStatus } from '../../shared/data/DataState';
import { Pagination, Sort, type Direction } from './Controls';

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  value?: (row: T) => string | number | null;
};
type Order = { key: string; direction: Direction };
type Identified = { id: string; disabled?: boolean };

export function TableHeader<T>({
  columns,
  order,
  onSort,
}: {
  columns: readonly Column<T>[];
  order?: Order;
  onSort?: (order: Order) => void;
}) {
  return (
    <thead>
      <tr>
        {columns.map((c) => {
          const selected = order?.key === c.key ? order.direction : 'none';
          return (
            <th key={c.key} scope="col" aria-sort={selected === 'none' ? undefined : selected}>
              {c.value && onSort ? (
                <Sort
                  header
                  label={ui(c.header)}
                  direction={selected}
                  onSort={(direction) => onSort({ key: c.key, direction })}
                />
              ) : (
                ui(c.header)
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

export function TableRow<T extends Identified>({
  row,
  columns,
  selected,
  preview,
}: {
  row: T;
  columns: readonly Column<T>[];
  selected?: boolean;
  preview?: 'Focus' | 'Hover';
}) {
  return (
    <tr data-preview={preview} data-selected={selected} aria-disabled={row.disabled || undefined}>
      {columns.map((c, i) =>
        i === 0 ? (
          <th key={c.key} scope="row">
            {selected && <span className="sr-only">Selected </span>}
            {c.cell(row)}
          </th>
        ) : (
          <td key={c.key}>{c.cell(row)}</td>
        ),
      )}
    </tr>
  );
}

type Props<T extends Identified> = {
  label: string;
  rows: readonly T[];
  columns: readonly Column<T>[];
  pageSize?: number;
  noun?: string;
  selected?: string;
  state?: DataStatus;
};
export function DataTable<T extends Identified>({
  label,
  rows,
  columns,
  pageSize,
  noun,
  selected,
  state,
}: Props<T>) {
  const [order, setOrder] = useState<Order>();
  const [page, setPage] = useState(1);
  const value = columns.find((c) => c.key === order?.key)?.value;
  const sorted = value
    ? [...rows].sort((a, b) => {
        const x = value(a),
          y = value(b);
        if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
        const compare =
          typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y), undefined, { numeric: true });
        return order?.direction === 'descending' ? -compare : compare;
      })
    : rows;
  const current = pageSize ? Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize))) : 1;
  const visible = pageSize ? sorted.slice((current - 1) * pageSize, current * pageSize) : sorted;
  if (state || !rows.length) return <DataState state={state ?? 'Empty'} />;
  return (
    <div className="sd-surface st-table">
      <div
        className="st-scroll"
        role="region"
        aria-label={ui(label) + ' ' + ui('table')}
        tabIndex={0}
      >
        <table aria-label={ui(label)} className="ss-type-body-small">
          <TableHeader
            columns={columns}
            order={order}
            onSort={(next) => {
              setOrder(next);
              setPage(1);
            }}
          />
          <tbody>
            {visible.map((row) => (
              <TableRow key={row.id} row={row} selected={selected === row.id} columns={columns} />
            ))}
          </tbody>
        </table>
      </div>
      {pageSize && (
        <Pagination
          noun={noun}
          page={current}
          pageSize={pageSize}
          total={rows.length}
          onPage={setPage}
        />
      )}
    </div>
  );
}
