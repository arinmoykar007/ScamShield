import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ScanHistory, Reports, Rules } from './Records';
import { Pagination, PageControl } from './Controls';
import { scans, reports, rules, dataGroups } from '../../../pages/design-system/dataInventory';

it('maps 19 table and 13 chart and state examples to unique source nodes', () => {
  expect(dataGroups.map((g) => g.variants.length)).toEqual([
    1, 5, 1, 1, 3, 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 4, 3,
  ]);
  expect(new Set(dataGroups.flatMap((g) => g.variants.map((v) => v.id))).size).toBe(32);
});
function setup() {
  const onAction = vi.fn();
  render(<ScanHistory rows={scans} onAction={onAction} />);
  return { onAction, user: userEvent.setup() };
}
const button = (name: string) => screen.getByRole('button', { name });
const ids = () => screen.getAllByRole('rowheader').map((e) => e.textContent);
it('renders the reference page with a distinct unknown score and action', async () => {
  const { user, onAction } = setup();
  expect(ids()).toEqual(['SS-1042', 'SS-1041', 'SS-1040', 'SS-1039', 'SS-1038']);
  expect(screen.getAllByRole('columnheader')).toHaveLength(6);
  expect(screen.getByText('Unknown risk')).toBeVisible();
  expect(screen.getByText('N/A')).toBeVisible();
  await user.click(button('Retry SS-1039'));
  expect(onAction).toHaveBeenCalledWith(scans[3]);
});
it('paginates to both boundaries and resets on filter submission', async () => {
  const { user } = setup();
  expect(button('Previous')).toBeDisabled();
  await user.click(button('Page 26'));
  expect(ids()).toHaveLength(3);
  expect(button('Next')).toBeDisabled();
  await user.click(button('Previous'));
  expect(button('Page 25')).toHaveAttribute('aria-current', 'page');
  await user.type(screen.getByRole('searchbox'), 'ss-1042{Enter}');
  expect(ids()).toEqual(['SS-1042']);
  expect(button('Page 1')).toHaveAttribute('aria-current', 'page');
});
it('combines category and text, then clears a no-results filter', async () => {
  const { user } = setup();
  await user.click(screen.getByRole('combobox'));
  await user.click(screen.getByRole('option', { name: 'Banking' }));
  await user.type(screen.getByRole('searchbox'), 'SS-1042');
  await user.click(button('Apply filters'));
  expect(screen.getByText('No matching results')).toBeVisible();
  await user.click(button('Clear search'));
  await user.click(button('Apply filters'));
  expect(ids()[0]).toBe('SS-1041');
  expect(screen.getByText('Showing 1–5 of 32 scans')).toBeVisible();
});
it('sorts numbers in either direction, keeps missing values last and resets paging', async () => {
  const user = userEvent.setup();
  render(<ScanHistory rows={scans.slice(0, 6)} onAction={vi.fn()} />);
  await user.click(button('Next'));
  await user.click(button('Risk score, sort ascending'));
  expect(ids()[0]).toBe('SS-1042');
  const head = button('Risk score, sort descending').closest('th');
  expect(head).toHaveAttribute('aria-sort', 'ascending');
  await user.click(button('Risk score, sort descending'));
  expect(ids()[0]).toBe('SS-1038');
  expect(head).toHaveAttribute('aria-sort', 'descending');
  await user.click(button('Next'));
  expect(ids()).toEqual(['SS-1039']);
});
it('keeps actions associated with the right records after sorting', async () => {
  const user = userEvent.setup(),
    action = vi.fn();
  render(
    <>
      <Reports rows={reports} onAction={action} />
      <Rules rows={rules} onAction={action} />
    </>,
  );
  const table = within(screen.getByRole('table', { name: 'Rules' }));
  await user.click(button('Weight, sort ascending'));
  expect(table.getAllByRole('rowheader')[0]).toHaveTextContent('RL-02');
  await user.click(button('Edit RL-02'));
  expect(action).toHaveBeenCalledWith(rules[1]);
  await user.click(button('Review RP-201'));
  expect(action).toHaveBeenCalledWith(reports[0]);
});
it('blocks disabled actions and page changes', async () => {
  const user = userEvent.setup(),
    action = vi.fn();
  render(
    <>
      <Reports rows={[{ ...reports[0], disabled: true }]} onAction={action} />
      <PageControl page={2} disabled onPage={action} />
      <Pagination total={0} pageSize={5} page={1} onPage={action} />
    </>,
  );
  for (const label of ['Review RP-201', 'Page 2', 'Previous', 'Next'])
    await user.click(button(label));
  expect(action).not.toHaveBeenCalled();
});
it('handles an empty history without presenting a successful scan', () => {
  render(<ScanHistory rows={[]} onAction={vi.fn()} />);
  expect(screen.getByText('No scans yet')).toBeVisible();
  expect(screen.queryByRole('table')).toBeNull();
});
