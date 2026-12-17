import { ui } from '../../../locales/ui';
import { useId } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DataState, type DataStatus } from '../../shared/data/DataState';
import { distribution, scaleFor, type Point, type RangeDays, type Segment } from './data';
import './charts.css';

export function ChartRange({
  days,
  onChange,
}: {
  days: RangeDays;
  onChange: (next: RangeDays) => void;
}) {
  return (
    <div className="sc-ranges" role="group" aria-label="Chart range">
      {([7, 30, 90] as const).map((n) => (
        <button
          key={n}
          type="button"
          className="sd-control ss-type-body-small"
          aria-pressed={days === n}
          onClick={() => onChange(n)}
        >
          Last {n} days
        </button>
      ))}
    </div>
  );
}
export function ChartTooltip({ title, value }: { title: string; value: number }) {
  return (
    <div className="sd-surface sc-tooltip ss-type-body-small">
      <strong>{title}</strong>
      <span>Scans: {value}</span>
    </div>
  );
}
export function ChartLegend({ items }: { items: readonly Segment[] }) {
  return (
    <ul aria-label="Scan types" className="sc-legend ss-type-body-small">
      {items.map((item) => (
        <li key={item.label}>
          <span style={{ background: item.fill }} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
type Trend = 'Line' | 'Area' | 'Bar';
const titles = { Line: 'Scan activity', Area: 'Scan volume', Bar: 'Daily scan counts' };
type DataProps<T> = { data: readonly T[]; days: RangeDays; state?: DataStatus; title?: string };
const blue = 'var(--ss-color-chart-blue)';
const tick = { fill: 'var(--ss-color-text-muted)', fontSize: 11 };
function Caption({ days }: { days: RangeDays }) {
  return <p className="sc-caption">Illustrative data · Last {days} days</p>;
}
export function TrendChart({
  kind,
  data,
  days,
  state,
  title = titles[kind],
}: DataProps<Point> & { kind: Trend }) {
  const id = useId();
  if (state || !data.length) return <DataState state={state ?? 'Empty'} />;
  const ticks = scaleFor(data),
    max = ticks[4];
  const bars = kind === 'Bar';
  const week = data.length === 7;
  return (
    <figure className="sd-surface sc-chart" aria-labelledby={id}>
      <h3 id={id} className="ss-type-heading-h3">
        {title}
      </h3>
      <Caption days={days} />
      <div className="sc-plot">
        <ResponsiveContainer
          width="100%"
          height={220}
          initialDimension={{ width: 560, height: 220 }}
        >
          <ComposedChart
            data={data}
            margin={{ top: 20, right: 20, left: 0, bottom: 0 }}
            accessibilityLayer
            title={title}
          >
            <CartesianGrid vertical={false} stroke="var(--ss-color-border-default)" syncWithTicks />
            <YAxis
              width={40}
              axisLine={false}
              tickLine={false}
              tickMargin={16}
              tick={tick}
              ticks={ticks}
              domain={[0, max]}
            />
            <XAxis
              dataKey="label"
              height={40}
              axisLine={false}
              tickLine={false}
              tickMargin={14}
              tick={tick}
              minTickGap={12}
              interval={week ? 0 : 'preserveStartEnd'}
              padding={
                week
                  ? bars
                    ? { left: 0, right: 17 }
                    : { left: 15, right: 17 }
                  : { left: 12, right: 12 }
              }
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{
                fill: 'var(--ss-color-feedback-information-background)',
                stroke: 'var(--ss-color-border-strong)',
              }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <ChartTooltip title={String(label)} value={Number(payload[0].value)} />
                ) : null
              }
            />
            {kind === 'Line' && (
              <Line
                name="Scans"
                type="linear"
                dataKey="value"
                stroke={blue}
                strokeWidth={3}
                dot={data.length === 1}
                isAnimationActive={false}
              />
            )}
            {kind === 'Area' && (
              <Area
                name="Scans"
                type="linear"
                dataKey="value"
                fill="var(--ss-color-blue-100)"
                fillOpacity={1}
                stroke={blue}
                strokeWidth={3}
                dot={data.length === 1}
                isAnimationActive={false}
              />
            )}
            {bars && (
              <Bar
                name="Scans"
                dataKey="value"
                fill={blue}
                maxBarSize={36}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sc-caption">
        Daily scan count · 0–{max} {ui('scans')}
        <span className="sr-only">{data.map((p) => p.label + ': ' + p.value).join(', ')}</span>
      </figcaption>
    </figure>
  );
}
export function DistributionChart({
  data,
  days,
  state,
  title = 'Scan type distribution',
}: DataProps<Segment>) {
  const id = useId();
  if (state || !data.length) return <DataState state={state ?? 'Empty'} />;
  const { items, total } = distribution(data);
  return (
    <figure className="sd-surface sc-chart sc-distribution" aria-labelledby={id}>
      <h3 className="ss-type-heading-h3" id={id}>
        {title}
      </h3>
      <Caption days={days} />
      <div className="sc-pie">
        {total > 0 ? (
          <div className="sc-ring">
            <ResponsiveContainer
              width="100%"
              height={240}
              initialDimension={{ width: 240, height: 240 }}
            >
              <PieChart
                margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                accessibilityLayer
                title={title}
              >
                <Pie
                  data={items}
                  nameKey="label"
                  dataKey="value"
                  innerRadius="55%"
                  outerRadius="83.3333333333%"
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  isAnimationActive={false}
                />
                <Tooltip
                  isAnimationActive={false}
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <ChartTooltip
                        title={String(payload[0].name)}
                        value={Number(payload[0].value)}
                      />
                    ) : null
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="sc-zero ss-type-body-small">No scans in this range</p>
        )}
        <ul className="ss-type-body-default">
          <li>{total} total scans</li>
          {items.map((item) => (
            <li key={item.label}>
              {item.label} · {item.value} ({item.percentage}%)
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="sc-caption">
        Total: {total} {ui('scans')}
      </figcaption>
    </figure>
  );
}
