import { renderToStaticMarkup } from 'react-dom/server';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { cardGroups, type Specimen } from '../../../pages/design-system/cardInventory';
import { CardSpecimen } from '../../../pages/design-system/CardSpecimen';
import { riskFor } from '../../shared/risk/risk';
import { RiskGauge, RiskProgressBar, EvidenceHighlight } from '../../shared/risk/Indicators';
import { ScanResultCard } from './ScanCards';
import { BaseCard } from './Cards';

const cases: Specimen[] = cardGroups.flatMap((group) =>
  group.variants.map((variant) => ({ family: group.family, ...variant }) as Specimen),
);
it('maps 48 indicators and 66 cards to distinct original nodes', () => {
  expect(cardGroups.map((g) => g.variants.length)).toEqual([
    10, 3, 5, 15, 5, 10, 13, 4, 5, 5, 2, 3, 6, 3, 1, 6, 3, 1, 1, 1, 4, 1, 1, 6,
  ]);
  expect(new Set(cases.map((c) => c.node)).size).toBe(114);
  expect(
    new Set(cases.map((c) => [c.family, c.label, 'size' in c ? c.size : ''].join('/'))).size,
  ).toBe(114);
});
it.each(cases)('$family $label $node', (item) => {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(<CardSpecimen item={item} notify={vi.fn()} />);
  expect(root.textContent?.trim()).toBeTruthy();
  expect(root.querySelector('button button,button input,a')).toBeNull();
  if (item.family.startsWith('Card/')) expect(root.querySelector('.ss-card')).toBeTruthy();
  if (item.family === 'Card/Skeleton') {
    expect(root.querySelector('[role=status]')).toBeTruthy();
    expect(root.querySelector('button,input')).toBeNull();
  }
  if (
    item.family === 'Card/ScanResult' ||
    item.family === 'Card/ScanHistory' ||
    item.family === 'Card/Evidence'
  )
    expect(root.querySelector('.ss-badge[data-risk=true]')).toBeTruthy();
  if (
    item.family === 'Card/URLReputation' ||
    item.family === 'Card/SystemStatus' ||
    item.family === 'Card/CommunityReport'
  )
    expect(root.querySelector('.ss-badge[data-risk=false]')).toBeTruthy();
  if (item.family === 'Card/AIExplanation') {
    expect(root.querySelector('[role=combobox]')).toBeTruthy();
    const content = root.querySelector('p[lang]');
    expect(content?.getAttribute('lang')).toBe(
      item.label === 'Hindi' ? 'hi' : item.label === 'Bengali' ? 'bn' : 'en',
    );
    if (item.label === 'Long') expect(content?.textContent?.length).toBeGreaterThan(300);
    if (item.label === 'Loading') expect(content?.getAttribute('aria-busy')).toBe('true');
    if (item.label === 'Unavailable') expect(content?.textContent).toContain('unavailable');
  }
  if (item.family === 'Card/ErrorState') expect(root.textContent).toContain('Retry analysis');
  if (item.family === 'Card/Quiz' || item.family === 'Card/LearningArticle')
    expect(root.querySelector('img')?.width).toBe(240);
  if (item.label === 'Disabled') expect(root.querySelector(':disabled')).toBeTruthy();
  if (item.family === 'Risk/Badge') expect(root.textContent).toBe(item.label + ' risk');
});
it.each([
  [0, 'Low'],
  [29, 'Low'],
  [30, 'Moderate'],
  [59, 'Moderate'],
  [60, 'High'],
  [79, 'High'],
  [80, 'Critical'],
  [100, 'Critical'],
])('maps %s to %s', (score, severity) => expect(riskFor(score).severity).toBe(severity));
it.each([null, undefined, -1, 101, NaN, Infinity, 12.5, '0', false])(
  'rejects %s without a safe fallback',
  (value) => {
    expect(riskFor(value)).toMatchObject({ score: null, severity: 'Unknown' });
  },
);
it('draws proportional meters and removes the fill and meter semantics when unavailable', () => {
  const meters = (score: number | null) => (
    <>
      <RiskGauge score={score} />
      <RiskProgressBar score={score} />
    </>
  );
  const { container, rerender } = render(meters(50));
  expect(screen.getAllByRole('meter')).toHaveLength(2);
  expect(container.querySelector('.ss-track>div')?.getAttribute('style')).toContain('50%');
  expect(container.querySelector('path:last-child')?.getAttribute('d')).toContain('86 8');
  rerender(meters(0));
  expect(container.querySelectorAll('path')).toHaveLength(1);
  expect(screen.getAllByRole('meter')[0].getAttribute('aria-valuenow')).toBe('0');
  rerender(meters(null));
  expect(screen.queryByRole('meter')).toBeNull();
  expect(container.querySelector('rect')?.getAttribute('stroke-dasharray')).toBe('4 4');
  expect(container.querySelector('.ss-track>div')).toBeNull();
  expect(screen.getAllByText('Unknown risk')).toHaveLength(2);
});
it('composes optional artwork and all four scan indicators', () => {
  const { container } = render(
    <>
      <BaseCard icon="Shield" title="Example" description="Example" body="Details" illustrated />
      <ScanResultCard
        title="Example"
        meta="Sample"
        score={72}
        summary="Example"
        showGauge
        onEvidence={vi.fn()}
        onCopy={vi.fn()}
      />
    </>,
  );
  expect(container.querySelectorAll('img,.ss-badge,.ss-score,.ss-gauge,.ss-progress')).toHaveLength(
    5,
  );
});
it('escapes evidence', () => {
  const { container } = render(<EvidenceHighlight treatment="High" text="<img src=x>" />);
  expect(container.querySelector('img')).toBeNull();
  expect(container.textContent).toBe('<img src=x>');
});
function show(family: string, label: string) {
  const item = cases.find((c) => c.family === 'Card/' + family && c.label === label)!;
  const notify = vi.fn();
  return {
    ...render(<CardSpecimen item={item} notify={notify} />),
    notify,
    user: userEvent.setup(),
  };
}
it('supports keyboard selection and focus', async () => {
  const { user } = show('Base', 'Selectable');
  await user.tab();
  const button = screen.getByRole('button');
  expect(document.activeElement).toBe(button);
  await user.keyboard(' ');
  expect(button.getAttribute('aria-pressed')).toBe('true');
  await user.keyboard('{Enter}');
  expect(button.getAttribute('aria-pressed')).toBe('false');
});
it('toggles the associated disclosure', async () => {
  const { user } = show('Base', 'Collapsed');
  const button = screen.getByRole('button');
  await user.click(button);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(document.getElementById(button.getAttribute('aria-controls')!)?.hidden).toBe(false);
});
it('updates safety tasks and resets completion', async () => {
  const { user } = show('SafetyPlan', 'Default');
  await user.click(screen.getAllByRole('checkbox')[2]);
  expect(screen.getByRole('status').textContent).toContain('3 of 5');
  await user.click(screen.getByText('Reset checklist'));
  expect(screen.getByRole('status').textContent).toContain('0 of 5');
});
it('ignores disabled actions', async () => {
  const { notify, user } = show('QuickAction', 'Disabled');
  await user.click(screen.getByRole('button'));
  expect(notify).not.toHaveBeenCalled();
});
