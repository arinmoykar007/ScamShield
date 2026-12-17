import { it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { SessionContext } from '../../context/session';
import { active, createDemoService } from '../../services/demo';
import { useRepository, ScanContext } from '../../features/scans/repository';
import { useState } from 'react';
import '../../locales/setup';
import AdminPages from './AdminPages';
import { applyAction, seedAdmin, type Change } from './model';
import { validateEditor } from './validation';
function Demo() {
  const { pathname } = useLocation(),
    repo = useRepository(),
    [seed] = useState(seedAdmin);
  return (
    <SessionContext.Provider
      value={{ session: active('admin'), update: vi.fn(), service: createDemoService() }}
    >
      <ScanContext.Provider value={{ ...repo, admin: repo.admin ?? seed }}>
        <AdminPages key={pathname} />
      </ScanContext.Provider>
    </SessionContext.Provider>
  );
}
function visit(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Demo />
    </MemoryRouter>,
  );
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const reason = () =>
  fireEvent.change(screen.getByLabelText(/Reason for action/), {
    target: { value: 'Fixture reviewed' },
  });
it('denies regular users, expired sessions, missing consent and missing redaction', () => {
  const data = seedAdmin(),
    now = Date.now(),
    admin = active('admin');
  const change: Change = {
    section: 'reports',
    action: 'Approve publication',
    entry: { ...data.records.reports[0], status: 'Published' },
    reason: 'Checked',
    reviewed: true,
  };
  expect(applyAction(data, active('user'), change, now)).toBe(data);
  expect(applyAction(data, admin, change, now + 36000000)).toBe(data);
  expect(applyAction(data, admin, { ...change, reviewed: false }, now)).toBe(data);
  expect(
    applyAction(data, admin, { ...change, entry: { ...change.entry, id: 'SR-1047' } }, now),
  ).toBe(data);
  const next = applyAction(data, admin, change, now);
  expect(next.records.reports[0].status).toBe('Published');
  expect(next.logs[0].target).toBe('SR-1048');
  expect(next.logs.length).toBe(data.logs.length + 1);
  expect(
    applyAction(
      next,
      admin,
      { section: 'roles', index: 0, action: 'Save', reason: 'test', grants: [] },
      now,
    ),
  ).toBe(next);
});
it('checks rule weight and question answers', () => {
  expect(
    validateEditor('Rule', 'Rule', {
      Category: 'a',
      Weight: '101',
      Condition: 'x',
      Explanation: 'a',
      Recommendation: 'b',
    }),
  ).toMatch(/whole/);
  const quiz = {
    Question: 'Test',
    Difficulty: 'Beginner',
    Answers: 'A\nB',
    Correct: '3',
    Feedback: 'Review',
  };
  expect(validateEditor('Quiz', 'Q', quiz)).toMatch(/distinct/);
  expect(validateEditor('Quiz', 'Q', { ...quiz, Correct: '2' })).toBe('');
});
it('requires a reason and confirms or cancels a suspension', async () => {
  visit('/admin/users/US-1024');
  click('Suspend account');
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.getByLabelText(/Reason for action/)).toHaveAccessibleDescription(
    /Enter an administrative reason/,
  );
  reason();
  click('Suspend account');
  click('Cancel');
  expect(screen.queryByRole('dialog')).toBeNull();
  click('Suspend account');
  click('Confirm action');
  expect(await screen.findByText('Local change recorded in audit log.')).toBeVisible();
  expect(within(screen.getByRole('table')).getAllByText('Suspended')).toHaveLength(2);
});
it('links the first editor validation error and keeps the draft editable', () => {
  visit('/admin/rules/new');
  click('Save draft');
  const name = screen.getByLabelText(/Rule name/);
  expect(name).toHaveFocus();
  expect(name).toHaveAttribute('aria-invalid', 'true');
  expect(name).toHaveAccessibleDescription('Complete every required field.');
  fireEvent.change(name, { target: { value: 'Urgency' } });
  expect(name).not.toHaveAttribute('aria-invalid');
  click('Test rule');
  expect(screen.getByLabelText(/Category/)).toHaveFocus();
  expect(name).toHaveValue('Urgency');
});
it('blocks publication without consent', () => {
  visit('/admin/reports/SR-1047');
  expect(screen.getByText('Approve publication').closest('button')).toBeDisabled();
});
it('validates a ticket reply before confirming', () => {
  visit('/admin/support/TK-1048');
  reason();
  click('Send reply');
  expect(screen.getByRole('alert')).toHaveTextContent('fictional reply');
});
it('offers safe navigation for an invalid administrator record', () => {
  visit('/admin/users/missing');
  expect(screen.getByText('Back to overview')).toBeVisible();
});
