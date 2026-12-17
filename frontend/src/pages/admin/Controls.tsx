import { ui, numberText } from '../../locales/ui';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../components/ui/tables/DataTable';
import { Button, Row, Panel, Search, Pick } from '../member/Shared';
import type { Entry, Section } from './model';
export function Facts({ items }: { items: Record<string, ReactNode> }) {
  return (
    <dl>
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <dt>{ui(k)}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
const listTitles = {
  users: 'Registered users',
  reports: 'Moderation queue',
  analysis: 'Recent analysis logs',
  rules: 'Detection rules',
  feedback: 'Feedback queue',
  learning: 'Learning library',
  support: 'Support tickets',
};
export function Listing({
  section,
  rows,
  compact = false,
  published = false,
}: {
  section: Section;
  rows: Entry[];
  compact?: boolean;
  published?: boolean;
}) {
  const [query, search] = useState(''),
    [filters, set] = useState<Record<string, string>>({}),
    [order, sort] = useState('Oldest first');
  const keys: Record<Section, [keyof Entry, string][]> = {
    users: [
      ['name', 'User / ID'],
      ['email', 'Email'],
      ['status', 'Status'],
      ['scans', 'Scans'],
    ],
    reports: published
      ? [
          ['id', 'Report'],
          ['category', 'Category'],
          ['helpful', 'Helpful'],
          ['flags', 'Flags'],
          ['status', 'Status'],
        ]
      : [
          ['id', 'Report ID'],
          ['category', 'Category'],
          ['priority', 'Priority'],
          ['status', 'Status'],
        ],
    analysis: [
      ['id', 'Scan ID'],
      ['category', 'Scanner'],
      ['duration', 'Duration'],
      ['status', 'Status'],
    ],
    rules: [
      ['name', 'Rule'],
      ['category', 'Scanner'],
      ['fields', 'Weight'],
      ['status', 'Status'],
    ],
    feedback: [
      ['id', 'Feedback'],
      ['name', 'Scan ID'],
      ['category', 'Issue'],
      ['status', 'Status'],
    ],
    learning: [
      ['name', 'Title'],
      ['category', 'Category'],
      ['fields', 'Type'],
      ['status', 'Status'],
    ],
    support: [
      ['id', 'Ticket'],
      ['name', 'Subject'],
      ['priority', 'Priority'],
      ['status', 'Status'],
    ],
  };
  const active = keys[section].filter(([k]) => !compact || k !== 'priority');
  const fields: (keyof Entry)[] = ['status'];
  if (section !== 'users') fields.push(section === 'support' ? 'priority' : 'category');
  if (section === 'support' || section === 'reports') fields.push('agent');
  const items = rows.filter(
    (r) =>
      [r.id, r.name, r.category, r.email, r.agent, r.fields?.Type]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      fields.every((k) => !filters[k] || filters[k] === 'All' || filters[k] === r[k]),
  );
  if (order === 'Newest first') items.reverse();
  const nav = useNavigate();
  const title = compact
    ? 'Recent reports'
    : published
      ? 'Published community reports'
      : listTitles[section];
  return (
    <Panel title={title}>
      {!compact && (
        <Row>
          <Search value={query} set={search} placeholder={'Search ' + section} />
          {fields.map((k) => (
            <Pick
              key={k}
              label={
                k === 'agent'
                  ? section === 'reports'
                    ? 'Assigned moderator'
                    : 'Assigned agent'
                  : (active.find(([f]) => f === k)?.[1] ?? 'Filter')
              }
              options={['All', ...new Set(rows.map((r) => String(r[k])))]}
              value={filters[k] ?? 'All'}
              set={(v) => set({ ...filters, [k]: v })}
            />
          ))}
          {section === 'users' && (
            <Pick
              label="Sort by registration"
              value={order}
              set={sort}
              options={['Oldest first', 'Newest first']}
            />
          )}
        </Row>
      )}
      {items.length ? (
        <DataTable
          key={query + JSON.stringify(filters) + order}
          label={title}
          rows={items}
          noun="records"
          pageSize={compact ? 2 : 4}
          columns={[
            ...active.map(([k, header]) => ({
              key: k,
              header,
              value: (r: Entry) =>
                k === 'fields'
                  ? (r.fields?.Weight ?? r.fields?.Type ?? '')
                  : typeof r[k] === 'number'
                    ? Number(r[k])
                    : String(r[k]),
              cell: (r: Entry) =>
                k === 'fields' ? (
                  r.fields?.Weight ? (
                    r.fields.Weight + ' pts'
                  ) : (
                    r.fields?.Type
                  )
                ) : k === 'name' && section === 'users' ? (
                  r.name + ' / ' + r.id
                ) : k === 'status' ? (
                  <strong data-status={r.status}>{ui(r.status)}</strong>
                ) : k === 'category' || k === 'priority' ? (
                  ui(String(r[k]))
                ) : typeof r[k] === 'number' ? (
                  numberText(Number(r[k]))
                ) : (
                  String(r[k])
                ),
            })),
            {
              key: 'action',
              header: 'Action',
              cell: (r) => (
                <Button
                  size="small"
                  appearance="link"
                  onClick={() => nav('/admin/' + section + '/' + r.id)}
                >
                  {section === 'reports'
                    ? 'Review'
                    : section === 'rules' || section === 'learning'
                      ? 'Edit'
                      : section === 'feedback' || section === 'analysis'
                        ? 'Investigate'
                        : 'View'}
                </Button>
              ),
            },
          ]}
        />
      ) : (
        <>
          <p role="status">{ui('No matching records')}</p>
          <Button
            appearance="outline"
            onClick={() => {
              search('');
              set({});
            }}
          >
            Reset filters
          </Button>
        </>
      )}
    </Panel>
  );
}
