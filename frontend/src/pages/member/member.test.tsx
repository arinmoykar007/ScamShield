import { it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within, renderHook, act } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import i18n from 'i18next';
import '../../locales/setup';
import { useRepository, ScanContext, createRepository } from '../../features/scans/repository';
import { analyse } from '../../features/scans/analysis';
import { SessionContext } from '../../context/session';
import { active, createDemoService } from '../../services/demo';
import { destination } from '../../routes/manifest';
import { Community } from '../community/Community';
import { filter, feed, initial } from '../community/feed';
import { Learning } from '../learning/Learning';
import { questions, scenarios, score } from '../learning/content';
import { Settings } from '../settings/Settings';
import { blank, sensitive } from './model';
function TestPage() {
  const { pathname } = useLocation();
  const [, root, view = '', id = ''] = pathname.split('/');
  const page = { root, view, id };
  return root === 'learning' ? (
    <Learning key={pathname} {...page} />
  ) : root === 'settings' ? (
    <Settings key={pathname} {...page} />
  ) : (
    <Community key={pathname} {...page} />
  );
}
function Demo() {
  const repo = useRepository();
  return (
    <SessionContext.Provider
      value={{ session: active('user'), service: createDemoService(), update: vi.fn() }}
    >
      <ScanContext.Provider value={repo}>
        <TestPage />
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
const enter = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { selector: 'input,textarea' }), {
    target: { value },
  });
it('resolves only supported member route roots and leaves admin isolated', () => {
  expect(destination('/community/details/1')?.path).toBe('/community');
  expect(destination('/learning/lesson/0-2')?.path).toBe('/learning');
  expect(destination('/admin/settings')).toBeUndefined();
  expect(destination('/settings-other')).toBeUndefined();
});
it('retains the incident on edit and requires consent before private tracking', async () => {
  visit('/report');
  fireEvent.click(screen.getByLabelText('SMS / messaging'));
  click('Continue');
  await screen.findByText('Incident information');
  click('Review report');
  expect(screen.getByRole('alert')).toBeVisible();
  enter(/Report title/, 'Private fixture');
  enter(/Incident description/, 'Unfamiliar parcel request');
  enter(/Incident date/, '2025-04-05');
  click('Review report');
  await screen.findByText('Privacy and consent');
  click('Back to edit');
  await screen.findByDisplayValue('Private fixture');
  click('Review report');
  await screen.findByText('Privacy and consent');
  click('Submit report');
  expect(screen.getByRole('alert')).toHaveTextContent('Confirm');
  fireEvent.click(screen.getByLabelText(/I reviewed/));
  click('Submit report');
  await screen.findByText(/Report ID/);
  click('Track my report');
  await screen.findByText('Private fixture');
  expect(feed.some((r) => r.title === 'Private fixture')).toBe(false);
});
it('warns on identifiers and filters fictional reports independently', () => {
  expect(sensitive('OTP: 123456')).toBe(true);
  expect(sensitive('name@example.invalid')).toBe(true);
  expect(filter({ ...initial, range: 'Last 7 days' })).toHaveLength(7);
  expect(filter({ ...initial, category: 'Phishing', search: 'bank verification' })).toHaveLength(1);
  expect(filter({ ...initial, search: 'missing record' })).toHaveLength(0);
});
it('offers a recovery path for invalid identifiers', () => {
  visit('/community/details/999');
  expect(screen.getByText('Report unavailable', { selector: 'h3' })).toBeVisible();
});
it('keeps bookmarks and completed lessons in the session', async () => {
  visit('/learning/lesson/0-0');
  click('Bookmark lesson');
  expect(screen.getByText('Remove bookmark')).toBeVisible();
  click('Mark complete & continue');
  await screen.findByRole('heading', { name: 'Common types of phishing emails', level: 1 });
  expect(screen.getByText('Module progress · 20%')).toBeVisible();
  click('Previous lesson');
  await screen.findByText('Remove bookmark');
});
it('calculates quiz scores and retains answers on offline retry', async () => {
  visit('/learning/quiz/0');
  click('Start quiz');
  expect(score([1, 1], [0, 1])).toBe(50);
  questions.forEach(([, , correct], i) => {
    fireEvent.click(screen.getAllByRole('radio')[correct]);
    if (i < 9) click('Next question');
  });
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  try {
    click('Submit quiz');
    expect(screen.getByRole('alert')).toHaveTextContent('Answers retained');
  } finally {
    online.mockRestore();
  }
  click('Retry submission');
  expect(screen.getByText('100%')).toBeVisible();
  click('Retake quiz');
  expect(screen.getAllByRole('radio')[0]).not.toBeChecked();
});
it('keeps card selections scoped to their scenario when navigating back', () => {
  visit('/learning/simulator');
  const first = () => screen.getAllByRole('radio')[0];
  const sign = () => screen.getAllByRole('checkbox')[0];
  expect(first()).toHaveAttribute('name', 'answer-0');
  fireEvent.click(first().closest('label')!);
  fireEvent.click(sign().closest('label')!);
  click('Submit decision');
  expect(first()).toHaveAttribute('name', 'answer-1');
  expect(first()).not.toBeChecked();
  expect(sign()).not.toBeChecked();
  click('Previous');
  expect(first()).toBeChecked();
  expect(sign()).toBeChecked();
});
it('explains decisions after five fictional scenarios', () => {
  visit('/learning/simulator');
  for (const s of scenarios) {
    fireEvent.click(screen.getByLabelText(s[3]));
    click('Submit decision');
  }
  expect(screen.getByText('5/5')).toBeVisible();
  expect(screen.getByText(/Check your account independently/)).toBeVisible();
});
it('confirms leaving practice', () => {
  visit('/learning/simulator');
  click('Exit practice');
  click('Resume attempt');
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('validates and updates a fictional profile', () => {
  visit('/settings/edit');
  click('Save changes');
  expect(screen.getByText(/Enter names/)).toBeVisible();
  enter(/First name/, 'Alex');
  enter(/Last name/, 'Demo');
  enter(/Display name/, 'Alex Demo');
  click('Save changes');
  expect(screen.getByText('Profile updated in this session.')).toBeVisible();
});
it('applies global language only on save', async () => {
  visit('/settings/language');
  fireEvent.click(screen.getAllByRole('combobox')[0]);
  fireEvent.click(await screen.findByRole('option', { name: /Hindi/ }));
  click('Save preferences');
  expect(i18n.language).toBe('hi');
  await act(() => i18n.changeLanguage('en'));
});
it('honours automatic saving and notification choices, then resets on logout', () => {
  const { result } = renderHook(useRepository);
  const { member } = createRepository();
  act(() =>
    result.current.patch({
      member: {
        ...member,
        draft: { ...blank, title: 'private' },
        preferences: {
          ...member.preferences,
          history: true,
          web: member.preferences.web.map(() => false),
        },
      },
    }),
  );
  act(() =>
    result.current.finishScan(analyse({ kind: 'Message', text: 'Example' }, 'SS-1051', 1), 'hi'),
  );
  expect(result.current.rows).toHaveLength(1);
  expect(result.current.notices).toHaveLength(0);
  act(() => result.current.reset(false));
  expect(result.current.member.draft.title).toBe('');
});
it('simulates 2FA with a fictional code only', () => {
  visit('/settings/two');
  enter(/Six-digit/, '111111');
  click('Verify & enable 2FA');
  expect(screen.getByText(/Invalid verification/)).toBeVisible();
  enter(/Six-digit/, '123456');
  click('Verify & enable 2FA');
  expect(screen.getByText(/2FA enabled in simulation/)).toBeVisible();
});
it('requires identity, acknowledgement and a second destructive confirmation', () => {
  visit('/settings/account');
  click('Delete account permanently');
  expect(screen.queryByRole('dialog')).toBeNull();
  enter(/Confirm identity/, 'demo-example');
  fireEvent.click(screen.getByLabelText(/I understand/));
  click('Delete account permanently');
  fireEvent.click(within(screen.getByRole('dialog')).getByText('Cancel'));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('shows first-time states and allows removing the last saved resource', async () => {
  visit('/learning');
  click('Start learning');
  await screen.findByText('Explore learning topics');
  fireEvent.click(screen.getAllByText('Explore topic')[0]);
  await screen.findByText('Bookmark module');
  click('Bookmark module');
  click('Explore topics');
  await screen.findByText('Saved resources');
  click('Saved resources');
  await screen.findByText('Remove bookmark');
  click('Remove bookmark');
  expect(screen.getByText('No resources yet')).toBeVisible();
});
it('retains draft on offline submission and allows retry', async () => {
  visit('/report');
  fireEvent.click(screen.getByLabelText('Phone call'));
  click('Continue');
  await screen.findByText('Incident information');
  enter(/Report title/, 'Unknown caller');
  enter(/Incident description/, 'Unexpected phone request');
  enter(/Incident date/, '2025-04-05');
  click('Review report');
  await screen.findByText('Privacy and consent');
  fireEvent.click(screen.getByLabelText(/I reviewed/));
  const network = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  try {
    click('Submit report');
    expect(screen.getByRole('alert')).toHaveTextContent('retained');
  } finally {
    network.mockRestore();
  }
  click('Retry');
  expect(await screen.findByText(/SR-1049/)).toBeVisible();
});
it('rejects unsupported evidence and can remove a local PDF', async () => {
  visit('/report');
  fireEvent.click(screen.getByLabelText('Phone call'));
  click('Continue');
  await screen.findByText('Incident information');
  const attach = (file: File) =>
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [file] } });
  attach(new File(['text'], 'test.txt', { type: 'text/plain' }));
  expect(screen.getByText('Unsupported file type.')).toBeVisible();
  attach(new File(['%PDF-1.4'], 'test.pdf', { type: 'application/pdf' }));
  await screen.findByText('Remove file');
  click('Remove file');
  expect(screen.queryByText(/test.pdf/)).toBeNull();
});
it('clears password fields even on an incorrect simulation', () => {
  visit('/settings/security');
  enter(/^Current password/, 'fictional');
  click('Update password');
  expect(screen.getByText(/Incorrect current password/)).toBeVisible();
  expect(screen.queryByDisplayValue('fictional')).toBeNull();
});
it('tracks simulated requests without retaining the contact address in the summary', () => {
  visit('/settings/support');
  enter(/Subject/, 'Demo issue');
  enter(/^Description/, 'Example request');
  click('Submit request');
  expect(screen.queryByText(/SUP-105/)).toBeNull();
  click('Keep editing');
  expect(screen.getByDisplayValue('Demo issue')).toBeVisible();
  click('Submit request');
  click('Confirm request');
  expect(screen.getByText(/SUP-105 · Demo issue/)).toBeVisible();
  expect(screen.getByText(/Nothing was sent/)).toBeVisible();
});
it('keeps export behind confirmation and can dismiss it', () => {
  visit('/settings/privacy');
  click('Download personal data');
  expect(screen.getByRole('dialog')).toHaveTextContent(
    'Private content and attachments are excluded',
  );
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('confirms community flags separately from helpful reactions', () => {
  visit('/community/feed');
  fireEvent.click(screen.getAllByText('Flag report')[0]);
  click('Cancel');
  expect(screen.queryByText('Flagged locally')).toBeNull();
  fireEvent.click(screen.getAllByText('Flag report')[0]);
  click('Submit flag');
  expect(screen.getByText('Flagged locally')).toBeVisible();
});
it('does not change the active email before simulated verification', () => {
  visit('/settings/edit');
  enter(/First name/, 'Example');
  enter(/Last name/, 'Demo');
  enter(/Display name/, 'Example Demo');
  enter(/Email address/, 'example@example.invalid');
  click('Save changes');
  expect(screen.getByText(/Pending · example/)).toBeVisible();
  click('Simulate verification');
  expect(screen.getByText('Email verified locally.')).toBeVisible();
});
