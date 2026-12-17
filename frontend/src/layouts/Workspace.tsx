import { ui } from '../locales/ui';
import { useState, useRef, useSyncExternalStore } from 'react';
import { IconButton } from '../components/ui/buttons';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AdminSidebar, UserSidebar } from '../components/ui/navigation/Sidebar';
import { Topbar } from '../components/ui/navigation/Headers';
import { ContentArea } from '../components/ui/layout/Layout';
import { ConnectionNotice } from '../components/ui/feedback/Recovery';
import { Dialog } from '../components/ui/feedback/Dialog';
import { SharedState } from '../components/ui/feedback/SharedState';
import { useSession } from '../context/session';
import { guest, demos } from '../services/demo';
import { useScans } from '../features/scans/repository';
import { usePreview } from '../pages/member/useMember';
import {
  destination,
  memberPaths,
  scanPaths,
  overview,
  workspaces,
  type Role,
} from '../routes/manifest';
import { WorkspaceFrame } from './WorkspaceFrame';

const mobile =
  import.meta.env.MODE === 'live' ? window.matchMedia('(max-width: 800px)') : undefined;
function observeWidth(listener: () => void) {
  mobile?.addEventListener('change', listener);
  return () => mobile?.removeEventListener('change', listener);
}
const smallScreen = () => mobile?.matches ?? false;
export function Fallback({ denied = false }: { denied?: boolean }) {
  const { session } = useSession();
  const navigate = useNavigate();
  return (
    <main className="route-error">
      <SharedState
        state={{
          kind: 'Error',
          tone: denied ? 'warning' : 'brand',
          title: denied ? 'Access restricted' : 'Page not found',
          description: denied
            ? 'Your demo role cannot access this workspace.'
            : 'This page may have moved or no longer exists.',
          action: session.stage === 'active' ? 'Go to dashboard' : 'Back to home',
        }}
        onAction={() => navigate(session.stage === 'active' ? overview(session.role) : '/')}
      />
    </main>
  );
}

export function Workspace({ role }: { role: Role }) {
  const { session } = useSession();
  const { pathname } = useLocation();
  if (session.stage === 'challenge') return <Navigate replace to="/verify-admin" />;
  if (session.stage !== 'active')
    return <Navigate replace to="/login" state={{ from: pathname }} />;
  if (session.role !== role) return <Navigate replace to="/access-denied" />;
  return <ActiveWorkspace role={role} />;
}
function ActiveWorkspace({ role }: { role: Role }) {
  const small = useSyncExternalStore(observeWidth, smallScreen);
  const drawer = useRef<HTMLDialogElement>(null);

  const scans = useScans();
  const { update, server } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const core = role === 'user' && scanPaths.includes(pathname);
  const { preferences: p, profile } = scans.member;
  const image = usePreview(profile.photo);
  const member = role === 'user' && memberPaths.includes(destination(pathname)?.path ?? '');
  const [sideOverride, toggle] = useState<{ value: boolean; pref: boolean }>();
  const collapsed = sideOverride?.pref === p.compact ? sideOverride.value : p.compact;
  const [logout, setLogout] = useState(false);
  const [unread, setUnread] = useState(true);
  const { t, i18n } = useTranslation();
  const admin = role === 'admin',
    routes = workspaces[role];
  const items = routes.map((r, i) => ({
    ...r,
    label: t(r.label),
    iconSize: i === 0 ? (24 as const) : (20 as const),
  }));
  const current =
    items.find(
      (r) =>
        r.path ===
        (['/settings/help', '/settings/support'].includes(pathname)
          ? '/faq'
          : admin
            ? pathname.split('/').slice(0, 3).join('/')
            : (destination(pathname)?.path ?? pathname)),
    ) ?? items[0];
  const root = t(admin ? 'admin' : 'workspace');
  function select(label: string) {
    drawer.current?.close();
    if (scans.member.locked && label !== 'Sign out') {
      navigate('/settings');
      return;
    }
    if (label === 'Sign out') {
      setLogout(true);
      return;
    }
    if (pathname === '/settings/edit' && scans.member.profileDraft) {
      if (!window.confirm(ui('Discard unsaved profile changes?'))) return;
      scans.patch({ member: { ...scans.member, profileDraft: undefined } });
    }
    const match = items.find(
      (r, i) =>
        r.label === label ||
        routes[i].label === label ||
        (admin && label === 'Settings' && routes[i].label === 'Admin settings'),
    );
    if (match?.path === '/scan') scans.patch({ draft: undefined });
    navigate(match?.path === '/faq' ? '/settings/help' : (match?.path ?? overview(role)));
  }
  const controls = {
    collapsed: small ? false : collapsed,
    onToggle: () => toggle({ value: !collapsed, pref: p.compact }),
    active: current.label,
    onSelect: select,
  };
  const side = admin ? (
    <AdminSidebar
      groups={[
        { heading: 'ADMIN WORKSPACE', items: items.filter((i) => i.path !== '/admin/profile') },
      ]}
      {...controls}
    />
  ) : (
    <UserSidebar
      groups={[{ heading: 'WORKSPACE', items: items.slice(0, 8) }]}
      account={{ heading: 'PREFERENCES', items: items.slice(8) }}
      {...controls}
    />
  );
  const bar = (
    <Topbar
      items={[{ label: root }, { label: current.label }]}
      user={
        admin && !server
          ? { name: t('Admin account'), email: demos[role] }
          : { name: profile.name, email: profile.email, image }
      }
      language={i18n.language}
      onLanguage={server?.language ?? ((l) => void i18n.changeLanguage(l))}
      onAction={select}
      notices={
        admin && !server
          ? [
              {
                id: 'sample',
                title: 'Demo notification',
                description: 'Welcome to the workspace preview.',
                icon: 'Flag',
                iconSize: 24,
                unread,
              },
            ]
          : scans.notices
      }
      onRead={
        server ? (id) => server.read(id) : admin ? () => setUnread(false) : (id) => scans.read(id)
      }
      onReadAll={server ? () => server.read() : admin ? () => setUnread(false) : () => scans.read()}
    />
  );
  if (scans.member.locked && pathname !== '/settings') return <Navigate replace to="/settings" />;
  return (
    <div
      className="live-workspace"
      data-focus={p.focus}
      data-motion={p.motion}
      data-contrast={p.contrast}
      data-text={p.size}
      lang={i18n.language}
    >
      <a href="#workspace-main" className="skip">
        {t('Skip to content')}
      </a>
      <WorkspaceFrame
        side={
          small ? (
            <dialog
              ref={drawer}
              id="workspace-navigation"
              aria-label={root}
              className="workspace-drawer"

              onClick={(e) => {
                if (e.target === e.currentTarget) drawer.current?.close();
              }}
            >
              <IconButton
                icon="X"
                appearance="inverse"
                aria-label={ui('Close menu')}
                onClick={() => drawer.current?.close()}
              />
              {side}
            </dialog>
          ) : (
            side
          )
        }
        bar={
          small ? (
            <div className="workspace-compact">
              <IconButton
                icon="Menu"
                appearance="ghost"

                aria-haspopup="dialog"
                aria-controls="workspace-navigation"
                aria-label={ui('Open menu')}
                onClick={() => {
                  drawer.current?.showModal();
                }}
              />
              {bar}
            </div>
          ) : (
            bar
          )
        }
      >
        <ContentArea key={pathname} label={root}>
          <main
            id="workspace-main"
            tabIndex={-1}
            className={
              core
                ? 'scan-page'
                : member
                  ? 'scan-page member-page'
                  : 'scan-page member-page admin-page'
            }
          >
            <ConnectionNotice />
            <Outlet />
          </main>
        </ContentArea>
      </WorkspaceFrame>
      {logout && (
        <Dialog
          copy={{
            title: 'Log out of ScamShield?',
            description: 'Any unsaved work may be lost. You can log in again whenever you need to.',
            cancel: 'Cancel',
            confirm: 'Log out',
          }}
          onCancel={() => setLogout(false)}
          onConfirm={() => {
            if (server) {
              setLogout(false);
              server.logout();
              return;
            }
            update(guest);
            navigate('/signed-out', { replace: true });
          }}
        />
      )}
    </div>
  );
}
