import { renderToStaticMarkup } from 'react-dom/server';
import { render, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { NavigationSpecimen } from '../../../pages/design-system/NavigationSpecimen';
import {
  examples,
  navigationGroups,
  user,
  notices,
  type Example,
} from '../../../pages/design-system/navigationInventory';
import { Avatar, AccountMenu, MenuItem } from './Account';
import { NotificationItem, NotificationMenu } from './Notifications';
import { SidebarItem } from './Sidebar';
import { Topbar } from './Headers';

it('covers 102 unique component nodes and four temporary shells', () => {
  expect(navigationGroups.map((g) => g.variants.length)).toEqual([
    12, 8, 2, 6, 2, 2, 2, 4, 5, 5, 15, 8, 7, 1, 4, 6, 3, 4, 2, 4, 4,
  ]);
  expect(new Set(examples.map((e) => e.node)).size).toBe(106);
  expect(new Set(examples.map((e) => JSON.stringify({ ...e, node: undefined }))).size).toBe(106);
});
it.each(examples)('$family $node', (item) => {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(<NavigationSpecimen item={item} onAction={vi.fn()} />);
  expect(root.firstElementChild).toBeTruthy();
  expect(root.querySelector('button button,button a,[role=menu]')).toBeNull();
  if ('state' in item) {
    if (item.state === 'Disabled') expect(root.querySelector('button:disabled')).toBeTruthy();
    if (item.state === 'Active' || item.state === 'Current')
      expect(root.querySelector('[aria-current=page]')).toBeTruthy();
    if (item.state === 'Open') expect(root.querySelector('[aria-expanded=true]')).toBeTruthy();
  }
  if (item.family === 'SidebarItem')
    expect(root.querySelector('button')?.getAttribute('aria-label')).toBe('Dashboard');
  if (item.family === 'SidebarGroup')
    expect(root.querySelectorAll('button')).toHaveLength(item.items);
  if (item.family === 'Avatar')
    expect(root.querySelector('[role=img]')?.getAttribute('data-size')).toBe(String(item.size));
  if (item.family === 'NotificationItem')
    expect(root.textContent?.includes('Unread')).toBe(item.status === 'Unread');
  if (item.family === 'NotificationMenu')
    expect(root.querySelectorAll('.sn-notice')).toHaveLength(item.state === 'Empty' ? 0 : 4);
  if (item.family === 'Breadcrumb')
    expect(root.querySelectorAll('[aria-current=page]')).toHaveLength(1);
  if (item.family === 'PublicHeader')
    expect(root.textContent).toContain(
      item.session === 'Signed in' ? 'Go to dashboard' : 'Get started',
    );
  if (item.family === 'AppShell') {
    expect(root.querySelector('.sn-sidebar')?.getAttribute('data-small')).toBe(
      String(item.mode === 'Collapsed'),
    );
    expect(root.querySelector('.sn-top')?.textContent).toContain(
      item.workspace === 'Admin' ? 'Admin Overview' : 'Dashboard',
    );
  }
});
function show(family: Example['family'], index = 0) {
  const item = examples.filter((e) => e.family === family)[index];
  const onAction = vi.fn();
  return {
    ...render(<NavigationSpecimen item={item} onAction={onAction} />),
    onAction,
    keyboard: userEvent.setup(),
  };
}
function sizes(el: Element, selector: string) {
  return Array.from(el.querySelectorAll(selector), (svg) => Number(svg.getAttribute('width')));
}
it.each(['UserSidebar', 'AdminSidebar'] as const)(
  '%s overrides only the first destination',
  (family) => {
    const { container } = show(family);
    expect(sizes(container, '.sn-side-item > svg:first-child')).toEqual([
      24, 20, 20, 20, 20, 20, 20, 20,
    ]);
    const standalone = render(
      <SidebarItem
        label="Dashboard"
        icon="LayoutDashboard"
        collapsed={false}
        active="Dashboard"
        onSelect={vi.fn()}
      />,
    );
    expect(sizes(standalone.container, 'svg')).toEqual([20]);
  },
);
it('overrides only the account profile icon', () => {
  const { container } = render(
    <>
      <MenuItem icon="UserRound" label="Profile" onClick={vi.fn()} />
      <AccountMenu user={user} onAction={vi.fn()} />
    </>,
  );
  expect(sizes(container, '.sn-menu-item svg')).toEqual([20, 24, 20, 20]);
});
it('keeps Flag at 16 outside the first inbox row', () => {
  const { container } = render(
    <>
      <NotificationItem notice={{ ...notices[0], iconSize: undefined }} onRead={vi.fn()} />
      <NotificationMenu notices={notices} onRead={vi.fn()} onReadAll={vi.fn()} />
    </>,
  );
  expect(sizes(container, '.sn-notice-icon svg')).toEqual([16, 24, 16, 16, 16]);
});
it('switches mode, exposes a tooltip, and selects without routing', async () => {
  const { keyboard } = show('UserSidebar');
  await keyboard.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
  await keyboard.tab({ shift: true });
  expect(screen.getByRole('tooltip')).toHaveTextContent('Settings');
  await keyboard.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
  await keyboard.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
});
it('expands breadcrumbs with a native button', async () => {
  const { keyboard } = show('Breadcrumb', 4);
  await keyboard.click(screen.getByRole('button', { name: 'Show intermediate pages' }));
  expect(screen.getByText('Scam Analysis')).toBeVisible();
});
it('excludes disabled actions from activation', async () => {
  const onClick = vi.fn();
  const keyboard = userEvent.setup();
  render(<MenuItem label="Profile" disabled onClick={onClick} />);
  await keyboard.click(screen.getByRole('button'));
  expect(onClick).not.toHaveBeenCalled();
});
it('falls back to initials after a local photo error', () => {
  const { container } = render(
    <Avatar name="Taylor Morgan" image="/profile.png" status="Online" />,
  );
  fireEvent.error(container.querySelector('img')!);
  expect(screen.getByRole('img', { name: 'Taylor Morgan, Online' })).toHaveTextContent('TM');
});
it('updates local counts, dismisses outside, and restores trigger focus on Escape', async () => {
  const { keyboard } = show('Topbar');
  const bell = screen.getByRole('button', { name: 'Notifications, 2 unread' });
  await keyboard.click(bell);
  await keyboard.click(screen.getByRole('button', { name: /Report received/ }));
  expect(bell).toHaveAccessibleName('Notifications, 1 unread');
  await keyboard.click(screen.getByText('Mark all as read'));
  expect(bell).toHaveAccessibleName('Notifications');
  expect(screen.getByText('Mark all as read').closest('button')).toBeDisabled();
  await keyboard.keyboard('{Escape}');
  expect(bell).toHaveFocus();
  await keyboard.click(bell);
  await keyboard.click(document.body);
  expect(bell).toHaveAttribute('aria-expanded', 'false');
});
it('switches account, notification and language surfaces exclusively', async () => {
  const { keyboard, onAction } = show('Topbar');
  const trigger = screen.getByRole('button', { name: /Account, Taylor/ });
  await keyboard.click(trigger);
  await keyboard.click(
    within(screen.getByRole('group', { name: 'Account actions' })).getByText('Profile'),
  );
  expect(onAction).toHaveBeenCalledWith('Profile');
  expect(trigger).toHaveFocus();
  await keyboard.click(trigger);
  await keyboard.click(screen.getByRole('combobox'));
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getAllByRole('option')).toHaveLength(3);
  await keyboard.click(screen.getByRole('button', { name: /Notifications/ }));
  expect(screen.queryByRole('listbox')).toBeNull();
});
it('preserves a long multilingual accessible account name and optional page title', () => {
  const name = 'हिन्दी বাংলা '.repeat(10).trim();
  render(
    <Topbar
      items={[{ label: 'Dashboard' }]}
      user={{ ...user, name }}
      language="bn"
      onLanguage={vi.fn()}
      notices={[]}
      onRead={vi.fn()}
      onReadAll={vi.fn()}
      title="Overview"
      onAction={vi.fn()}
    />,
  );
  expect(screen.getByRole('button', { name: 'Account, ' + name })).toBeTruthy();
  expect(screen.getByText('Overview')).toBeVisible();
});
