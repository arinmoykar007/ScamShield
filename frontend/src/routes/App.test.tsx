import { render, screen, within, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi } from 'vitest';
import { SessionContext } from '../context/session';
import { Workspace, Fallback } from '../layouts/Workspace';
import { Route, Routes } from 'react-router-dom';
import { active } from '../services/demo';
import { AppRoutes } from '../App';
import { createDemoService, demos } from '../services/demo';
import { authPages, publicPages, workspaces } from './manifest';

function visit(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
  return userEvent.setup();
}
const heading = (name: string) => screen.findByRole('heading', { name }, { timeout: 4000 });
const button = (name: string) => screen.getByRole('button', { name });

it('has unique page paths and separates the two workspaces', () => {
  const paths = [...Object.values(authPages), ...Object.values(publicPages)].map(([path]) => path);
  expect(new Set(paths).size).toBe(paths.length);
  expect(
    workspaces.admin.every(
      (a) => a.path.startsWith('/admin') && !workspaces.user.some((u) => u.path === a.path),
    ),
  ).toBe(true);
});
it('navigates public pages and filters questions by their answers', async () => {
  const user = visit('/');
  await screen.findByText('SMARTER SCAM AWARENESS', {}, { timeout: 4000 });
  await user.click(screen.getByRole('link', { name: 'FAQ & Help' }));
  await heading('How can we help you?');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'portfolio' } });
  expect(screen.getByText('What is ScamShield?').closest('details')).toHaveAttribute('open');
  expect(screen.queryByText('What can I scan?')).toBeNull();
});
it('gives interactive quiz feedback without submitting anything', async () => {
  const user = visit('/scam-awareness');
  await heading('What would you do?');
  await user.click(screen.getAllByRole('radio')[1]);
  expect(screen.getByRole('status')).toHaveTextContent('Correct');
});
it('rejects incomplete contact forms', async () => {
  const user = visit('/contact');
  await heading('Send us a message.');
  await user.click(button('Send message'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Check the highlighted fields');
  expect(screen.getByLabelText(/Full name/)).toHaveAttribute('aria-invalid', 'true');
});
it('blocks mismatched confirmation and missing consent', async () => {
  const user = visit('/signup');
  await heading('Create your account');
  await user.type(screen.getByPlaceholderText('Enter your password'), 'fictional-demo');
  await user.click(button('Create account'));
  await screen.findByText('Passwords must match.');
  expect(screen.getByText('Accept the terms to create an account.')).toBeInTheDocument();
});
it('requires a demo challenge for admin and never registers an administrator', async () => {
  const service = createDemoService();
  expect(await service.login(demos.admin, 'sample')).toBe('challenge');
  expect(await service.verify('000000')).toBe(false);
  expect(await service.verify('123456')).toBe(true);
  expect(await service.register()).toBe('user');
});
it('simulates a single use recovery window and expiry', async () => {
  vi.useFakeTimers();
  try {
    const service = createDemoService();
    async function complete<T>(result: Promise<T>) {
      await vi.advanceTimersByTimeAsync(400);
      return result;
    }
    expect(await complete(service.reset('fictional-demo'))).toBe(false);
    await complete(service.recover());
    expect(await complete(service.reset('fictional-demo'))).toBe(true);
    expect(await complete(service.reset('fictional-demo'))).toBe(false);
    await complete(service.recover());
    vi.advanceTimersByTime(601000);
    expect(await complete(service.reset('fictional-demo'))).toBe(false);
  } finally {
    vi.useRealTimers();
  }
});
it('guards a private deep link and supports confirmed logout', async () => {
  const user = visit('/history');
  await heading('Welcome back');
  await user.click(button('User demo'));
  await user.type(screen.getByPlaceholderText('Enter your password'), 'fictional');
  await user.click(button('Log in'));
  await heading('Scan history');
  await user.click(button('Collapse sidebar'));
  expect(button('Expand sidebar')).toHaveAttribute('aria-expanded', 'false');
  await user.click(screen.getByRole('button', { name: /Account, Alex Morgan/i }));
  await user.click(button('Sign out'));
  await user.click(within(screen.getByRole('dialog')).getByText('Log out'));
  await waitFor(() => expect(document.title).toContain('Signed out'));
});
it('rejects a signed-in user on the admin route', async () => {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <SessionContext.Provider
        value={{ session: active('user'), service: createDemoService(), update: vi.fn() }}
      >
        <Routes>
          <Route path="/admin" element={<Workspace role="admin" />} />
          <Route path="/access-denied" element={<Fallback denied />} />
        </Routes>
      </SessionContext.Provider>
    </MemoryRouter>,
  );
  await heading('Access restricted');
  expect(screen.queryByRole('navigation', { name: 'Administration' })).toBeNull();
});
it('shows a safe fallback for unknown routes', async () => {
  visit('/missing-page');
  await heading('Page not found');
});
