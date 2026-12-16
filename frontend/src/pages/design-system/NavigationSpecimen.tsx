import { WorkspaceFrame } from '../../layouts/WorkspaceFrame';
import { useState, type ReactNode } from 'react';
import * as S from '../../components/ui/navigation/Sidebar';
import * as A from '../../components/ui/navigation/Account';
import * as N from '../../components/ui/navigation/Notifications';
import * as H from '../../components/ui/navigation/Headers';
import { Tooltip } from '../../components/ui/navigation/Popover';
import { SelectOption } from '../../components/ui/forms/Select';
import {
  notices,
  account,
  administration,
  system,
  workspace,
  community,
  user,
  publicLinks,
  type Example,
} from './navigationInventory';

function useInbox(initial = 'Unread') {
  const [messages, setMessages] = useState(() =>
    initial === 'Empty'
      ? []
      : notices.map((n) => ({ ...n, unread: n.unread && initial === 'Unread' })),
  );
  const read = (id?: string) =>
    setMessages((list) => list.map((n) => (!id || n.id === id ? { ...n, unread: false } : n)));
  return { notices: messages, onRead: read, onReadAll: () => read() };
}

type LocaleControl = { value: string; change: (value: string) => void };
function BarExample({
  locale,
  page,
  panel = 'Default',
  onAction,
}: {
  locale?: LocaleControl;
  page: string;
  panel?: string;
  onAction: (s: string) => void;
}) {
  const inbox = useInbox();
  const [language, setLanguage] = useState('en');
  const [preview, setPreview] = useState(panel);
  const clear = () => setPreview('Default');
  return (
    <div
      className="sg-bar"
      data-panel={preview}
      onPointerDownCapture={clear}
      onFocusCapture={clear}
    >
      <H.Topbar
        user={user}
        items={[{ label: page, icon: 'LayoutDashboard' }]}
        {...inbox}
        language={locale?.value ?? language}
        onLanguage={locale?.change ?? setLanguage}
        onAction={onAction}
      />
      {preview !== 'Default' && (
        <div inert className="sg-open">
          {preview === 'Account open' ? (
            <A.AccountMenu user={user} onAction={onAction} />
          ) : preview === 'Notifications open' ? (
            <N.NotificationMenu {...inbox} />
          ) : (
            <div className="sf-menu" role="listbox" aria-label="Language preview">
              <SelectOption label="English" value="en" selected />
              <SelectOption label="हिन्दी — Hindi" value="hi" lang="hi" />
              <SelectOption label="বাংলা — Bengali" value="bn" lang="bn" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function WorkspaceExample({
  locale,
  children,
  admin,
  collapsed: initial,
  shell,
  onAction,
}: {
  locale?: LocaleControl;
  children?: ReactNode;
  admin: boolean;
  collapsed: boolean;
  shell: boolean;
  onAction: (s: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(initial);
  const [active, setActive] = useState(admin ? 'Admin Overview' : 'Dashboard');
  const controls = {
    collapsed,
    active,
    onSelect: setActive,
    onToggle: () => setCollapsed(!collapsed),
  };
  const side = admin ? (
    <S.AdminSidebar groups={[administration, system]} {...controls} />
  ) : (
    <S.UserSidebar groups={[workspace, community]} account={account} {...controls} />
  );
  if (!shell) return <div className="sg-sidebar">{side}</div>;
  return (
    <WorkspaceFrame
      side={side}
      bar={<BarExample page={active} onAction={onAction} locale={locale} />}
    >
      {children ?? (
        <div className="sg-placeholder">
          <div className="ss-type-button-small text-ss-text-muted">WORKSPACE CONTENT</div>
          <div className="ss-type-heading-h3">Neutral content placeholder</div>
          <p className="ss-type-body-small text-ss-text-secondary">
            Compose page content independently of the navigation.
          </p>
        </div>
      )}
    </WorkspaceFrame>
  );
}

const crumbs: H.Crumb[] = [
  { label: 'Dashboard', icon: 'LayoutDashboard' },
  { label: 'Scam Analysis' },
  { label: 'Analysis Result' },
  { label: 'Scan Details' },
  { label: 'Current page' },
];
const depths = { One: 1, Two: 2, Three: 3, Four: 4, Overflow: 5 };
export function NavigationSpecimen({
  item,
  onAction,
}: {
  item: Example;
  onAction: (s: string) => void;
}) {
  const state = 'state' in item ? item.state : 'Default';
  const [collapsed, setCollapsed] = useState('mode' in item && item.mode === 'Collapsed');
  const [active, setActive] = useState(
    item.family === 'SidebarGroup'
      ? item.items === 5
        ? 'Admin Overview'
        : 'Dashboard'
      : state === 'Active'
        ? 'Dashboard'
        : '',
  );
  const [current, setCurrent] = useState('Home');
  const [open, setOpen] = useState(state === 'Open');
  const [read, setRead] = useState(false);
  const inbox = useInbox(state);
  const selection = { collapsed, active, onSelect: setActive };
  const toggle = { collapsed, onToggle: () => setCollapsed(!collapsed) };
  const trigger = { open, onClick: () => setOpen(!open) };
  switch (item.family) {
    case 'SidebarItem':
      return (
        <S.SidebarItem
          {...selection}
          label="Dashboard"
          icon="LayoutDashboard"
          disabled={state === 'Disabled'}
        />
      );
    case 'SidebarToggle':
      return <S.SidebarToggle {...toggle} />;
    case 'SidebarHeader':
      return <S.SidebarHeader collapsed={collapsed} />;
    case 'SidebarGroup':
      return (
        <S.SidebarGroup
          {...selection}
          heading="WORKSPACE"
          items={(item.items === 2 ? account : item.items === 3 ? workspace : administration).items}
        />
      );
    case 'SidebarFooter':
      return <S.SidebarFooter {...selection} {...toggle} account={account} />;
    case 'UserSidebar':
    case 'AdminSidebar':
    case 'AppShell':
      return (
        <WorkspaceExample
          shell={item.family === 'AppShell'}
          collapsed={collapsed}
          admin={
            item.family === 'AdminSidebar' ||
            (item.family === 'AppShell' && item.workspace === 'Admin')
          }
          onAction={onAction}
        />
      );
    case 'Tooltip':
      return <Tooltip label="Scam Analysis" placement={item.placement} />;
    case 'BreadcrumbItem':
      return (
        <H.BreadcrumbItem
          label="Dashboard"
          current={state === 'Current'}
          disabled={state === 'Disabled'}
          onClick={() => onAction('Dashboard')}
        />
      );
    case 'Breadcrumb':
      return (
        <H.Breadcrumb
          items={crumbs.slice(0, depths[item.depth])}
          overflow={item.depth === 'Overflow'}
          onSelect={(i) => onAction(crumbs[i].label)}
        />
      );
    case 'Avatar':
      return <A.Avatar {...user} size={item.size} content={item.content} />;
    case 'AccountTrigger':
      return <A.AccountTrigger {...trigger} user={user} compact={item.mode === 'Compact'} />;
    case 'MenuItem':
      return (
        <A.MenuItem
          label="Profile"
          icon="UserRound"
          disabled={state === 'Disabled'}
          selected={state === 'Selected' || undefined}
          destructive={state === 'Destructive'}
          onClick={() => onAction('Profile')}
        />
      );
    case 'AccountMenu':
      return <A.AccountMenu user={user} onAction={onAction} />;
    case 'NotificationTrigger':
      return <N.NotificationTrigger {...trigger} />;
    case 'NotificationItem':
      return (
        <N.NotificationItem
          notice={{
            id: 'sample',
            title: 'Report received',
            description: 'Your scam report is queued for review.',
            time: '5 min ago',
            icon: 'Flag',
            unread: item.status === 'Unread' && !read,
          }}
          onRead={() => {
            setRead(true);
            onAction('Report received');
          }}
        />
      );
    case 'NotificationMenu':
      return <N.NotificationMenu {...inbox} />;
    case 'PublicLink':
      return (
        <H.PublicLink label="Home" active={state === 'Active'} onClick={() => onAction('Home')} />
      );
    case 'PublicHeader':
      return (
        <H.PublicHeader
          user={item.session === 'Signed in' ? user : undefined}
          links={publicLinks}
          active={current}
          onAction={(label) => {
            if (publicLinks.includes(label)) setCurrent(label);
            onAction(label);
          }}
        />
      );
    case 'Topbar':
      return <BarExample page="Dashboard" panel={item.panel} onAction={onAction} />;
  }
}
