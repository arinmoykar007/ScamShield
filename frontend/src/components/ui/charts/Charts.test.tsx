import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ChartRange, ChartLegend, ChartTooltip, TrendChart, DistributionChart } from './Charts';
import { distribution, scaleFor } from './data';
import { activity, segments } from '../../../pages/design-system/dataInventory';
import { DataState } from '../../shared/data/DataState';

it('derives the ring and all text from the corrected counts', () => {
  const { items, total } = distribution(segments(7));
  expect(total).toBe(128);
  expect(items.map((i) => [i.label, i.value, i.percentage])).toEqual([
    ['Message', 64, 50],
    ['URL', 40, 31.25],
    ['Screenshot', 24, 18.75],
  ]);
  const { container } = render(<ChartLegend items={items} />);
  expect(screen.getAllByRole('listitem').map((e) => e.textContent)).toEqual([
    'Message',
    'URL',
    'Screenshot',
  ]);
  expect(container.querySelectorAll('li span')).toHaveLength(3);
});
it('keeps the original seven points, ticks and zero baseline', () => {
  const series = activity(7);
  expect(series.map((p) => p.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  expect(series.map((p) => p.value)).toEqual([24, 40, 32, 58, 46, 70, 62]);
  expect(scaleFor(series)).toEqual([0, 20, 40, 60, 80]);
  expect(scaleFor([{ label: 'Mon', value: 105 }]).at(-1)).toBeGreaterThanOrEqual(105);
});
it.each([7, 30, 90] as const)('selects %i days and supplies one point per day', async (days) => {
  const change = vi.fn(),
    user = userEvent.setup();
  render(<ChartRange days={7} onChange={change} />);
  await user.click(screen.getByRole('button', { name: 'Last ' + days + ' days' }));
  expect(change).toHaveBeenCalledWith(days);
  const series = activity(days);
  expect(new Set(series.map((p) => p.label)).size).toBe(days);
  expect(distribution(segments(days)).total).toBeGreaterThan(0);
});
it('renders zero counts without inventing a distribution', () => {
  const data = segments(7).map((p) => ({ ...p, value: 0 }));
  render(<DistributionChart data={data} days={7} />);
  expect(screen.getByText('Message · 0 (0%)')).toBeVisible();
  expect(screen.getByText('Total: 0 scans')).toBeVisible();
  expect(screen.getByRole('figure')).toHaveAccessibleName('Scan type distribution');
});
it('exposes zero values in tooltips', () => {
  render(<ChartTooltip title="18 Apr 2026" value={0} />);
  expect(screen.getByText('Scans: 0')).toBeVisible();
});
it.each(['Line', 'Area', 'Bar'] as const)('provides an empty %s state', (kind) => {
  render(<TrendChart kind={kind} data={[]} days={7} />);
  expect(screen.getByRole('status')).toHaveTextContent('No scans yet');
});
it.each(['Loading', 'Empty', 'NoResults', 'Error'] as const)('announces %s', (state) => {
  render(<DataState state={state} />);
  const el = screen.getByRole(state === 'Error' ? 'alert' : 'status');
  expect(el).toHaveAttribute('aria-busy', String(state === 'Loading'));
  expect(el.querySelector('h3')?.textContent).toBeTruthy();
});
