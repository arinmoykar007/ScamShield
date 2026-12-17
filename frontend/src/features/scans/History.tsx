import { ui, numberText } from '../../locales/ui';
import { useState } from 'react';
import { PageHeader, Row } from '../../components/ui/layout/Layout';
import { Button, IconButton } from '../../components/ui/buttons';
import { DateField, SearchField, Select } from '../../components/ui/forms';
import { DataTable } from '../../components/ui/tables/DataTable';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { ToastViewport } from '../../components/ui/feedback/Notifications';
import { useToasts } from '../../components/ui/feedback/useToasts';
import { Icon } from '../../components/shared/brand/Icon';
import { presentation } from '../../components/shared/risk/risk';
import { day, defaults, filterScans, kinds, rules, type Scan } from './analysis';
import { Choices, Metrics, NewScan, Panel, Rating, View } from './Common';
import { useScans } from './repository';
import { ExportPanel } from './ExportPanel';

function preview(r: Scan) {
  return r.input.subject || r.input.text;
}
function Comparison({
  pair,
  back,
  download,
}: {
  pair: Scan[];
  back: () => void;
  download: () => void;
}) {
  const common = pair[0].evidence.filter((e) => pair[1].evidence.some((b) => b.label === e.label));
  return (
    <>
      <PageHeader
        heading="h1"
        title="Compare scan results"
        description="Review common indicators across two previous scans."
        actions={
          <Button appearance="outline" onClick={back}>
            Change scans
          </Button>
        }
      />
      <div className="scan-pair">
        {pair.map((r, i) => (
          <Panel key={r.id} title={'Scan ' + (i ? 'B' : 'A') + ' · ' + r.id}>
            <p className="scan-excerpt">{preview(r)}</p>
            <Row>
              <Rating record={r} />
              {ui(r.input.kind)} · {day(r.date)}
              <View record={r} />
            </Row>
          </Panel>
        ))}
      </div>
      <Panel title="Warning indicator comparison">
        <DataTable
          label="Indicator comparison"
          rows={rules.map(([label]) => ({ id: label }))}
          columns={[
            { key: 'name', header: 'Indicator', cell: (r) => r.id },
            ...pair.map((s) => ({
              key: s.id,
              header: s.id,
              cell: ({ id }: { id: string }) => {
                if (s.score === null) return 'Unknown';
                const detected = s.evidence.some((e) => e.label === id);
                return (
                  <span className="scan-indicator" data-detected={detected}>
                    <Icon name={detected ? 'TriangleAlert' : 'Search'} size={16} />
                    {detected ? 'Detected' : 'Not detected'}
                  </span>
                );
              },
            })),
          ]}
        />
        <p>
          Common patterns: {common.map((e) => e.label).join(', ') || 'None confirmed'}. This does
          not establish a shared sender.
        </p>
        <Row>
          <Button leadingIcon="Download" onClick={download}>
            Export comparison
          </Button>
        </Row>
      </Panel>
    </>
  );
}
function Filters({
  filters: f,
  apply,
}: {
  filters: typeof defaults;
  apply: (patch: Partial<typeof defaults>) => void;
}) {
  const choices = {
    type: [defaults.type, ...kinds],
    risk: [defaults.risk, ...Object.keys(presentation)],
    sort: ['Newest', 'Oldest', 'Highest score'],
  };
  return (
    <div className="scan-filters">
      <SearchField
        autoComplete="off"
        label="Search history"
        placeholder="Search by ID or preview"
        value={f.query}
        onChange={(e) => apply({ query: e.target.value })}
        onSearchValue={(query) => apply({ query })}
      />
      {(['type', 'risk', 'sort'] as const).map((key, i) => (
        <Select
          key={key}
          label={['Scanner', 'Risk', 'Sort'][i]}
          value={f[key]}
          options={choices[key].map((value) => ({ value, label: value }))}
          onValueChange={(v) => apply({ [key]: v })}
        />
      ))}
      <DateField label="From" value={f.from} onChange={(e) => apply({ from: e.target.value })} />
      <DateField label="Through" value={f.to} onChange={(e) => apply({ to: e.target.value })} />
    </div>
  );
}
export function History() {
  const { rows, remove, bookmark } = useScans();
  const [f, set] = useState(defaults);
  const [ids, select] = useState<string[]>([]);
  const [deletion, ask] = useState<'clear' | 'delete'>();
  const [compare, pair] = useState(false);
  const [report, send] = useState<Scan[]>();
  const toasts = useToasts();
  const list = filterScans(rows, f);
  const selected = rows.filter((r) => ids.includes(r.id));
  function apply(change: Partial<typeof f>) {
    set({ ...f, ...change });
    select([]);
  }
  function star(keys: string[], value: boolean) {
    bookmark(keys, value);
    select([]);
    toasts.enqueue({
      tone: 'Success',
      title: value ? 'Bookmark saved' : 'Bookmark removed',
      description: ui('{{total}} updated in this session.', { total: numberText(keys.length) }),
    });
  }
  function top() {
    document.querySelector('.sl-area')?.scrollTo?.(0, 0);
    document.querySelector('main')?.focus();
  }
  function download(records: Scan[]) {
    send(records);
    top();
  }
  if (report)
    return (
      <>
        <PageHeader
          heading="h1"
          title="Export scan history"
          description="Review your selection before downloading."
        />
        <ExportPanel rows={report} close={() => send(undefined)} />
      </>
    );
  if (compare && selected.length === 2)
    return (
      <Comparison pair={selected} back={() => pair(false)} download={() => download(selected)} />
    );
  const clear = deletion === 'clear';
  return (
    <>
      <PageHeader
        heading="h1"
        title="Scan history"
        description="View and manage your previous security analyses. Illustrative data lasts only for this session."
        actions={<NewScan />}
      />
      {!rows.length ? (
        <>
          <Panel title="No scans yet">
            Your scan history is empty. Start your first scan below.
          </Panel>
          <Choices quick />
        </>
      ) : (
        <>
          <Metrics rows={rows} history />
          <Filters filters={f} apply={apply} />
          <Row spread>
            <Row>
              <Button
                appearance={f.stars ? 'outline' : 'primary'}
                aria-pressed={!f.stars}
                onClick={() => apply({ stars: false })}
              >
                All scans
              </Button>
              <Button
                appearance={f.stars ? 'primary' : 'outline'}
                aria-pressed={f.stars}
                onClick={() => apply({ stars: true })}
              >
                Bookmarked scans
              </Button>
              <Button
                appearance="outline"
                disabled={selected.length !== 2}
                onClick={() => {
                  pair(true);
                  top();
                }}
              >
                Compare scans
              </Button>
              <span role="status">
                {ui('{{total}} selected · Select 2 to compare', { total: numberText(ids.length) })}
              </span>
            </Row>
            <Button appearance="link" onClick={() => apply(defaults)}>
              Reset filters
            </Button>
          </Row>
          {!!ids.length && (
            <Row>
              <Button appearance="outline" onClick={() => star(ids, true)}>
                Bookmark selected
              </Button>
              <Button appearance="outline" onClick={() => download(selected)}>
                Export selected
              </Button>
              <Button appearance="destructiveOutline" onClick={() => ask('delete')}>
                Delete selected
              </Button>
              <Button appearance="ghost" onClick={() => select([])}>
                Deselect all
              </Button>
            </Row>
          )}
          {list.length ? (
            <Panel>
              <Row spread>
                <h3 className="ss-type-heading-h3">Previous scans</h3>
                <Button
                  appearance="link"
                  size="small"
                  onClick={() => select(list.map((r) => r.id))}
                >
                  Select all matches
                </Button>
              </Row>
              <DataTable
                key={JSON.stringify(f)}
                label="Previous scans"
                rows={list}
                pageSize={7}
                columns={[
                  {
                    key: 'id',
                    header: 'Scan ID',
                    cell: (r) => (
                      <label>
                        <input
                          type="checkbox"
                          aria-label={ui('Select') + ' ' + r.id}
                          checked={ids.includes(r.id)}
                          onChange={(e) =>
                            select(
                              e.target.checked ? [...ids, r.id] : ids.filter((id) => id !== r.id),
                            )
                          }
                        />{' '}
                        {r.id}
                      </label>
                    ),
                  },
                  { key: 'kind', header: 'Type', cell: (r) => ui(r.input.kind) },
                  {
                    key: 'content',
                    header: 'Content preview',
                    cell: (r) => (
                      <div className="scan-excerpt" dir="auto">
                        {preview(r)}
                      </div>
                    ),
                  },
                  { key: 'risk', header: 'Risk / score', cell: (r) => <Rating record={r} /> },
                  { key: 'date', header: 'Date', cell: (r) => day(r.date) },
                  {
                    key: 'actions',
                    header: 'Actions',
                    cell: (r) => (
                      <div className="scan-actions">
                        <View record={r} />
                        <IconButton
                          size="small"
                          appearance={r.bookmarked ? 'secondary' : 'ghost'}
                          icon="Flag"
                          aria-label={
                            ui(r.bookmarked ? 'Remove bookmark' : 'Bookmark') + ' ' + r.id
                          }
                          aria-pressed={r.bookmarked}
                          onClick={() => star([r.id], !r.bookmarked)}
                        />
                      </div>
                    ),
                  },
                ]}
              />
            </Panel>
          ) : (
            <SharedState
              state={{
                kind: 'Empty',
                tone: 'brand',
                title: 'No matching scans',
                description:
                  f.from && f.to && f.from > f.to
                    ? 'End date must be on or after start date.'
                    : 'Change the filters or bookmark a scan.',
                action: 'Show all scans',
              }}
              onAction={() => apply(defaults)}
            />
          )}
          <Row spread>
            <Button leadingIcon="Download" disabled={!list.length} onClick={() => download(list)}>
              {list.length === rows.length ? 'Export history' : 'Export filtered scans'}
            </Button>
            <Button appearance="destructiveOutline" onClick={() => ask('clear')}>
              Clear history
            </Button>
          </Row>
        </>
      )}
      {deletion && (
        <Dialog
          copy={{
            title: clear ? 'Clear entire history?' : 'Delete selected scans?',
            description: ui(
              'Remove {{total}} scans and their bookmarks from this session? This cannot be undone.',
              {
                count: clear ? rows.length : ids.length,
                total: numberText(clear ? rows.length : ids.length),
              },
            ),
            destructive: true,
            cancel: 'Cancel',
            confirm: clear ? 'Clear all scans' : 'Delete scans',
          }}
          onCancel={() => ask(undefined)}
          onConfirm={() => {
            remove(clear ? rows.map((r) => r.id) : ids);
            select([]);
            ask(undefined);
          }}
        />
      )}
      <ToastViewport toasts={toasts} />
    </>
  );
}
