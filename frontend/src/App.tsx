import { ui } from './locales/ui';
import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import './locales/setup';
import { useTranslation } from 'react-i18next';
import { Recovery } from './components/ui/feedback/Recovery';
import { SharedState } from './components/ui/feedback/SharedState';
import './layouts/site.css';
import { SessionProvider as DemoProvider } from './context/SessionProvider';
import {
  scanPaths,
  memberPaths,
  destination,
  publicPages,
  authPages,
  workspaceRoles,
  workspaces,
  type PublicId,
  type AuthId,
} from './routes/manifest';
import { PublicLayout } from './layouts/PublicLayout';
import { Workspace, Fallback } from './layouts/Workspace';
import { AuthLayout } from './layouts/AuthLayout';

const live = import.meta.env.MODE === 'live';
const SessionProvider = live ? lazy(() => import('./live/Session')) : DemoProvider;
const AdminPages = live
  ? lazy(() => import('./live/Admin'))
  : lazy(() => import('./pages/admin/AdminPages'));
const MemberPages = live
  ? lazy(() => import('./live/Member'))
  : lazy(() => import('./pages/member/MemberPages'));
const ScanPages = live
  ? lazy(() => import('./live/Scans'))
  : lazy(() => import('./features/scans/ScanPages'));
const PublicPage = lazy(() => import('./pages/public/PublicPage'));
const AuthPage = live
  ? lazy(() => import('./live/Auth'))
  : lazy(() => import('./pages/auth/AuthPage'));
const Showcase = import.meta.env.DEV
  ? lazy(() => import('./pages/design-system/Foundations'))
  : null;
function NavigationEffects() {
  const { pathname, hash, key } = useLocation();
  const { i18n } = useTranslation();
  const visits = useRef(new Map<string, number>());
  const action = useNavigationType();
  useLayoutEffect(() => {
    const page = [...Object.values(publicPages), ...Object.values(authPages)].find(
      ([path]) => path === pathname,
    );
    const dest =
      destination(pathname) ??
      workspaceRoles
        .flatMap((role) => workspaces[role])
        .find(
          (r) =>
            r.path === pathname ||
            (r.path.startsWith('/admin/') && pathname.startsWith(r.path + '/')),
        );
    document.title =
      ui(
        page?.[1] ??
          dest?.label ??
          (pathname === '/access-denied'
            ? 'Access restricted'
            : pathname === '/design-system'
              ? 'Design system'
              : 'Page not found'),
      ) + ' | ScamShield';
  }, [pathname, i18n.language]);
  useLayoutEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) {
      target.scrollIntoView?.();
      target.focus({ preventScroll: true });
    } else {
      document.documentElement.scrollTop = action === 'POP' ? (visits.current.get(key) ?? 0) : 0;
      const el = document.querySelector<HTMLElement>('main');
      if (el) {
        el.tabIndex = -1;
        el.focus({ preventScroll: true });
      }
    }
    const history = visits.current;
    return () => {
      history.set(key, window.scrollY);
      if (history.size > 80) history.delete(history.keys().next().value!);
    };
  }, [key, pathname, hash, action]);
  return null;
}
export function AppRoutes() {
  const { i18n } = useTranslation();
  useLayoutEffect(() => {
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);
  return (
    <Suspense fallback={<p role="status">{ui('Loading…')}</p>}>
      <SessionProvider>
        <Recovery>
          <Suspense
            fallback={
              <SharedState
                state={{
                  kind: 'Loading',
                  title: 'Loading…',
                  tone: 'brand',
                  description: 'Preparing the page…',
                }}
              />
            }
          >
            <Routes>
              {Showcase && <Route path="/design-system" element={<Showcase />} />}
              <Route element={<PublicLayout />}>
                {(Object.keys(publicPages) as PublicId[]).map((id) => (
                  <Route
                    key={id}
                    path={publicPages[id][0]}
                    element={<PublicPage key={id} id={id} />}
                  />
                ))}
              </Route>
              <Route element={<AuthLayout />}>
                {(Object.keys(authPages) as AuthId[]).map((id) => (
                  <Route key={id} path={authPages[id][0]} element={<AuthPage key={id} id={id} />} />
                ))}
              </Route>
              {workspaceRoles.map((role) => (
                <Route key={role} element={<Workspace role={role} />}>
                  {workspaces[role]
                    .filter((r) => r.path !== publicPages.help[0])
                    .map((r) => (
                      <Route
                        key={r.path}
                        path={
                          role === 'admin' || memberPaths.includes(r.path) ? r.path + '/*' : r.path
                        }
                        element={
                          memberPaths.includes(r.path) ? (
                            <MemberPages />
                          ) : role === 'user' && scanPaths.includes(r.path) ? (
                            <ScanPages />
                          ) : (
                            <AdminPages />
                          )
                        }
                      />
                    ))}
                </Route>
              ))}
              <Route path="/access-denied" element={<Fallback denied />} />
              <Route path="*" element={<Fallback />} />
            </Routes>
            <NavigationEffects />
          </Suspense>
        </Recovery>
      </SessionProvider>
    </Suspense>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
