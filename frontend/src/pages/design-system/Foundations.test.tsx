import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect } from 'vitest';
import Foundations from './Foundations';
import { primitives, semantics, recipes, dimensions, layout } from './inventory';
import source from '../../../../docs/design-system/DESIGN_TOKENS.json';

it('connects all 169 source names to the preview without duplicates', () => {
  const names = [...source.colors.primitives, ...source.colors.semantic].map(
    (r) => 'color-' + r.name,
  );
  const measures = [source.spacing, source.dimensions, source.radii, source.borders].flatMap((g) =>
    g.records.map((r) => r.name),
  );
  const expected = [
    ...names,
    ...measures,
    ...source.layout.records.map((r) => 'layout-' + r.name),
    ...source.typography.styles.map((s) => s.name.replace('ScamShield/', 'ss-type-')),
  ].map((n) =>
    n
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replaceAll('/', '-')
      .toLowerCase(),
  );
  expect(new Set(expected).size).toBe(169);
  expect([...primitives, ...semantics, ...dimensions, ...layout, ...recipes].sort()).toEqual(
    expected.sort(),
  );
});

it('retains a single recipe and independent measurements after merging', () => {
  render(<Foundations />);
  const button = screen.getByRole('button', { name: 'Copy CSS' });
  const classes = Array.from(button.classList);
  expect(classes.filter((c) => c.startsWith('ss-type-'))).toEqual(['ss-type-button-default']);
  expect(classes.filter((c) => c.startsWith('rounded-'))).toEqual([
    'rounded-[var(--ss-radius-default)]',
  ]);
  expect(classes.filter((c) => c.startsWith('p-'))).toEqual(['p-[var(--ss-space-8)]']);
  expect(button).toHaveClass(
    'text-ss-text-inverse',
    'border-[length:var(--ss-size-border-standard)]',
    'border-ss-action-primary-default',
    'hover:bg-ss-action-primary-hover',
    'focus-visible:outline-ss-border-focus',
  );
});

it('switches palettes and exercises all collections with the keyboard', async () => {
  const user = userEvent.setup();
  const { container } = render(<Foundations />);
  expect(container.querySelectorAll('.sample')).toHaveLength(32);
  await user.click(screen.getByRole('button', { name: 'Semantic' }));
  expect(container.querySelectorAll('.sample')).toHaveLength(55);
  const group = within(screen.getByRole('group'));
  await user.click(group.getByRole('button', { name: /Typography/ }));
  expect(container.querySelectorAll('p[lang]')).toHaveLength(21);
  await user.tab();
  await user.keyboard('{Enter}');
  expect(container.querySelectorAll('.entry')).toHaveLength(39);
  await user.tab();
  await user.keyboard('{Enter}');
  expect(container.querySelectorAll('.entry')).toHaveLength(22);
  // The composed workspace has its own sidebar toggle when its lazy chunk resolves.
  const grid = within(container.querySelector<HTMLElement>('.specimen')!);
  await user.click(grid.getByRole('button', { name: 'Collapse sidebar' }));
  expect(grid.getByRole('button', { name: 'Expand' })).toHaveAttribute('aria-expanded', 'false');
});
