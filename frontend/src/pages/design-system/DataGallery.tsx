import { useState } from 'react';
import { DataState } from '../../components/shared/data/DataState';
import {
  ChartLegend,
  ChartRange,
  ChartTooltip,
  DistributionChart,
  TrendChart,
} from '../../components/ui/charts/Charts';
import type { RangeDays } from '../../components/ui/charts/data';
import { TableHeader, TableRow } from '../../components/ui/tables/DataTable';
import { ScanHistory, Reports, Rules } from '../../components/ui/tables/Records';
import { scanColumns } from '../../components/ui/tables/recordColumns';
import { PageControl, Sort, type Direction } from '../../components/ui/tables/Controls';
import { activity, segments, scans, reports, rules, dataGroups } from './dataInventory';
import './data-gallery.css';

function Tables() {
  const [result, setResult] = useState('');
  function action(row: { id: string; action: string }) {
    setResult(row.action + ' · ' + row.id);
  }
  return (
    <section data-gallery="tables">
      <h2 className="ss-type-heading-h2">Tables, filters &amp; pagination</h2>
      <p className="ss-type-body-small text-ss-text-secondary">
        Illustrative data · The first five scans reproduce the reference. Later pages use fictional
        records. Actions are simulated locally.
      </p>
      <h3 className="ss-type-heading-h3">Scan history</h3>
      <ScanHistory rows={scans} onAction={action} />
      {result && <output className="ss-type-body-small">Simulated action · {result}</output>}
      <h3 className="ss-type-heading-h3">Reports</h3>
      <Reports rows={reports} onAction={action} />
      <h3 className="ss-type-heading-h3">Rules</h3>
      <Rules rows={rules} onAction={action} />
    </section>
  );
}
function Charts() {
  const [days, setDays] = useState<RangeDays>(7);
  const data = activity(days),
    items = segments(days);
  return (
    <section data-gallery="charts">
      <h2 className="ss-type-heading-h2">Charts &amp; data visualization</h2>
      <p className="ss-type-body-small text-ss-text-secondary">
        Independent illustrative datasets · Focus a chart and use the arrow keys to explore daily
        values.
      </p>
      <ChartRange days={days} onChange={setDays} />
      <div className="dg-grid">
        {(['Line', 'Area', 'Bar'] as const).map((kind) => (
          <TrendChart key={kind} kind={kind} data={data} days={days} />
        ))}
        <DistributionChart data={items} days={days} />
      </div>
      <details className="dg-details ss-type-body-small">
        <summary>View daily scan counts · {days} days</summary>
        <ul>
          {data.map((p) => (
            <li key={p.label}>
              {p.label} · {p.value} scans
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
function SortSample({ initial }: { initial: Direction }) {
  const [direction, setDirection] = useState(initial);
  return <Sort direction={direction} onSort={setDirection} />;
}
function Controls() {
  const [selected, setSelected] = useState('Selected');
  const [page, setPage] = useState('Selected');
  const columns = scanColumns(() => {}, true);
  return (
    <section data-gallery="controls">
      <h2 className="ss-type-heading-h2">Controls &amp; states</h2>
      <p className="ss-type-body-small text-ss-text-secondary">
        Illustrative specimens · Default, hover, selected, focus and disabled rows.
      </p>
      <div className="st-scroll st-plain" role="region" aria-label="Row states" tabIndex={0}>
        <table aria-label="Row specimens" className="ss-type-body-small">
          <TableHeader columns={columns} />
          <tbody>
            {dataGroups[1].variants.map(({ id, state }) => (
              <TableRow
                key={id}
                row={{ ...scans[0], disabled: state === 'Disabled' }}
                columns={scanColumns(() => setSelected(state), true)}
                preview={state === 'Hover' || state === 'Focus' ? state : undefined}
                selected={selected === state}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="dg-inline">
        <div>
          <h3 className="ss-type-heading-h3">Sort</h3>
          <div className="dg-samples">
            {(['none', 'ascending', 'descending'] as const).map((direction) => (
              <SortSample key={direction} initial={direction} />
            ))}
          </div>
        </div>
        <div>
          <h3 className="ss-type-heading-h3">Page controls</h3>
          <div className="dg-samples">
            {dataGroups[5].variants.map(({ id, state }) => (
              <div key={id} className="ss-type-caption-default">
                <PageControl
                  page={2}
                  current={page === state}
                  preview={state === 'Hover' || state === 'Focus' ? state : undefined}
                  disabled={state === 'Disabled'}
                  onPage={() => setPage(state)}
                />
                <p>{state}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="dg-inline">
        <div>
          <h3 className="ss-type-heading-h3">Legend</h3>
          <ChartLegend items={segments(7)} />
        </div>
        <div>
          <h3 className="ss-type-heading-h3">Tooltip</h3>
          <ChartTooltip title="18 Apr 2026" value={62} />
        </div>
      </div>
      <h3 className="ss-type-heading-h3">Data states</h3>
      <div className="dg-grid">
        {dataGroups[15].variants.map(({ id, state }) => (
          <DataState key={id} state={state} />
        ))}
      </div>
    </section>
  );
}
export function DataGallery() {
  return (
    <div className="dg-gallery">
      <Tables />
      <Charts />
      <Controls />
    </div>
  );
}
