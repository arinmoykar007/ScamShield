import { useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AdminSidebar, UserSidebar } from '../components/ui/navigation/Sidebar';
import { Topbar } from '../components/ui/navigation/Headers';
import { ContentArea, PageHeader } from '../components/ui/layout/Layout';
import { Dialog } from '../components/ui/feedback/Dialog';
import { SharedState } from '../components/ui/feedback/SharedState';
import { useSession } from '../context/session';
import { guest, demos } from '../services/demo';
import { useScans } from '../features/scans/repository';
import { scanPaths, overview, workspaces, type Role } from '../routes/manifest';
import { WorkspaceFrame } from './WorkspaceFrame';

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
  const scans = useScans();
  const { update } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const core = role === 'user' && scanPaths.includes(pathname);
  const [collapsed, toggle] = useState(false);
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
  const current = items.find((r) => r.path === pathname) ?? items[0];
  const root = t(admin ? 'admin' : 'workspace');
  function select(label: string) {
    if (label === 'Sign out') {
      setLogout(true);
      return;
    }
    const match = items.find(
      (r, i) =>
        r.label === label ||
        routes[i].label === label ||
        (admin && label === 'Settings' && r.label === 'Admin settings'),
    );
    if (match?.path === '/scan') scans.patch({ draft: undefined });
    navigate(match?.path ?? overview(role));
  }
  const controls = {
    collapsed,
    onToggle: () => toggle(!collapsed),
    active: current.label,
    onSelect: select,
  };
  const side = admin ? (
    <AdminSidebar groups={[{ heading: 'ADMIN WORKSPACE', items }]} {...controls} />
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
      user={{ name: admin ? 'Admin account' : 'My account', email: demos[role] }}
      language={i18n.language}
      onLanguage={(l) => void i18n.changeLanguage(l)}
      onAction={select}
      notices={
        admin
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
      onRead={admin ? () => setUnread(false) : (id) => scans.read(id)}
      onReadAll={admin ? () => setUnread(false) : () => scans.read()}
    />
  );
  return (
    <div className="live-workspace" lang={i18n.language}>
      <WorkspaceFrame side={side} bar={bar}>
        <ContentArea key={pathname} label={root}>
          <main className={core ? 'scan-page' : undefined}>
            {core ? (
              <Outlet />
            ) : (
              <>
                <PageHeader
                  title={current.label}
                  lang={i18n.language}
                  description={t('placeholder')}
                />
                <Outlet />
                <Link className="site-link" to="/">
                  Back to home
                </Link>
              </>
            )}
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
            update(guest);
            navigate('/signed-out', { replace: true });
          }}
        />
      )}
    </div>
  );
}
