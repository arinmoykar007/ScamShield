import { expect, it } from 'vitest';
import { render, screen, fireEvent, act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '../../locales/setup';
import { analyse, validate, fixtures, day, defaults, filterScans, maxBytes } from './analysis';
import { csv, summary } from './report';
import { useRepository, ScanContext } from './repository';
import { Scanner } from './Scanner';
import { Result } from './Result';
import { History } from './History';
import { ExportPanel } from './ExportPanel';
import { explanation } from './explanation';

const records = fixtures(Date.UTC(2026, 11, 16, 12));
const button = (name: string) => screen.getByRole('button', { name });
function Demo({ history = false }) {
  const repo = useRepository();
  return (
    <MemoryRouter>
      <ScanContext.Provider value={{ ...repo, rows: records }}>
        {history ? <History /> : <Scanner />}
      </ScanContext.Provider>
    </MemoryRouter>
  );
}
it('preserves literal text and merges overlapping evidence while highlighting repeats', () => {
  const text = '  Send BANK details\n\tSend bank details  <img src=x>। এখনই পিন দিন! today!';
  const current = analyse({ kind: 'Message', text }, 'demo', 0);
  const { result } = renderHook(useRepository);
  const { container } = render(
    <MemoryRouter>
      <ScanContext.Provider value={{ ...result.current, current }}>
        <Result />
      </ScanContext.Provider>
    </MemoryRouter>,
  );
  const original = container.querySelector('.scan-original')!;
  expect(original.textContent).toBe(text);
  expect(original.querySelector('img')).toBeNull();
  expect(Array.from(original.querySelectorAll('mark'), (m) => m.textContent)).toEqual([
    'BANK details',
    'bank details',
    'এখনই',
    'পিন',
  ]);
});
it('requires meaningful input and all email fields', () => {
  expect(validate({ kind: 'Message', text: '  ' })).toBeTruthy();
  expect(validate({ kind: 'Screenshot', text: '' })).toBeTruthy();
  const input = records[0].input;
  expect(validate(input)).toBe('');
  for (const change of [{ sender: 'test' }, { subject: ' ' }, { text: '' }])
    expect(validate({ ...input, ...change })).toBeTruthy();
});
it('accepts web addresses without credentials and rejects non-web input', () => {
  for (const text of [
    'https://',
    'file:///tmp',
    'https://user:pass@example.invalid',
    'javascript:alert(1)',
    'https://a b.invalid',
  ])
    expect(validate({ kind: 'URL', text })).toBeTruthy();
  expect(validate(records[2].input)).toBe('');
});
it('rejects unsupported or oversized screenshot files', () => {
  render(<Demo />);
  fireEvent.click(screen.getByText('Screenshot'));
  const input = screen.getByLabelText('Drop your screenshot here');
  fireEvent.change(input, {
    target: { files: [new File(['abc'], 'demo.txt', { type: 'text/plain' })] },
  });
  expect(screen.getByText('Unsupported file type.')).toBeVisible();
  fireEvent.change(input, {
    target: {
      files: [new File([new Uint8Array(maxBytes + 1)], 'demo.png', { type: 'image/png' })],
    },
  });
  expect(screen.getByText('File exceeds the size limit.')).toBeVisible();
});
it('requires confirmation and cancels local processing back to the preview', () => {
  render(<Demo />);
  fireEvent.click(screen.getByText('Message'));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Example message' } });
  fireEvent.click(button('Review message'));
  expect(screen.getByText('Example message')).toBeVisible();
  fireEvent.click(button('Start analysis'));
  expect(screen.getByRole('progressbar')).toBeVisible();
  fireEvent.click(button('Cancel scan'));
  expect(button('Start analysis')).toBeVisible();
  expect(screen.queryByRole('progressbar')).toBeNull();
});
it('scores once per rule with reconciled capped points and reproducible output', () => {
  expect(records[1].score).toBe(65);
  expect(new Set(records.map((r) => r.severity)).size).toBe(5);
  const input = {
    ...records[1].input,
    text: 'urgent urgent send password and pay by gift card https://example.invalid',
  };
  const a = analyse(input, 'id', 0);
  expect(a.score).toBe(100);
  expect(a).toEqual(analyse(input, 'id', 0));
  for (const r of [...records, a])
    if (r.score !== null) expect(r.evidence.reduce((v, e) => v + e.points, 0)).toBe(r.score);
  expect(records[2].status).toBe('Partial');
});
it('keeps failures and insufficient evidence unknown in all languages', () => {
  const r = analyse({ kind: 'Message', text: '?' }, 'id', 0);
  expect(r.score).toBeNull();
  expect(analyse(records[1].input, 'id', 0, 'failure').severity).toBe('Unknown');
  expect(explanation(r, 'hi')).toContain('अज्ञात');
  expect(explanation(r, 'bn')).toContain('অজানা');
  expect(explanation(r, 'en')).toContain('Unknown');
});
it('combines search, date, type, risk, bookmarks and sorting', () => {
  expect(
    filterScans(records, {
      ...defaults,
      type: 'Message',
      risk: 'High',
      query: 'ACCOUNT',
      from: day(records[0].date),
      stars: true,
    }),
  ).toEqual([records[1]]);
  expect(filterScans(records, { ...defaults, sort: 'Highest score' })[0]).toBe(records[2]);
  expect(filterScans(records, { ...defaults, to: '2000-01-01' })).toHaveLength(0);
});
it('only compares exactly two scans', () => {
  render(<Demo history />);
  const choose = (index: number) =>
    fireEvent.click(screen.getByLabelText('Select ' + records[index].id));
  choose(0);
  expect(button('Compare scans')).toBeDisabled();
  choose(1);
  choose(2);
  expect(button('Compare scans')).toBeDisabled();
  choose(2);
  fireEvent.click(button('Compare scans'));
  expect(screen.getByRole('table', { name: 'Indicator comparison' })).toBeVisible();
  for (const label of ['Detected', 'Not detected']) {
    const cell = screen.getAllByText(label)[0];
    expect(cell).toHaveAttribute('data-detected', String(label === 'Detected'));
    expect(cell.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
});
it('saves once, bookmarks, deletes and resets private records across accounts', () => {
  const { result } = renderHook(useRepository);
  const current = analyse({ kind: 'Message', text: 'Fictional private data' }, 'SS-1050', 1);
  act(() => result.current.patch({ current }));
  act(() => result.current.save());
  act(() => result.current.save());
  expect(result.current.rows).toHaveLength(1);
  act(() => result.current.bookmark([current.id], true));
  expect(result.current.rows[0].bookmarked).toBe(true);
  act(() => result.current.remove([current.id]));
  expect(result.current.current).toBeUndefined();
  expect(result.current.rows).toHaveLength(0);
  act(() => result.current.patch({ current, draft: current.input, rows: [current] }));
  act(() => result.current.reset(true));
  expect(JSON.stringify(result.current)).not.toContain('Fictional private data');
  expect(result.current.rows).toHaveLength(7);
  act(() => result.current.reset(false));
  expect(result.current.rows).toHaveLength(0);
});
it('excludes source from summaries and neutralizes formulas even after whitespace', () => {
  for (const prefix of ['=', '+', '-', '@', ' \t=']) {
    const r = analyse({ kind: 'Message', text: prefix + 'private "demo",\nvalue' }, 'id', 1);
    expect(summary(r) + csv([r])).not.toContain('private');
    expect(csv([r], true)).toContain('"\'' + prefix + 'private ""demo""');
  }
});
it('requires explicit privacy confirmation to include submitted text', () => {
  render(<ExportPanel rows={records} close={() => {}} />);
  const box = screen.getByLabelText(/Include original text/);
  fireEvent.click(box);
  expect(box).not.toBeChecked();
  fireEvent.click(button('Include original text'));
  expect(box).toBeChecked();
});
