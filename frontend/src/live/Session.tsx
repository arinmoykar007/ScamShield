import { useEffect, useState, useEffectEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SessionContext } from '../context/session';
import { ScanContext, useRepository } from '../features/scans/repository';
import {
  identity,
  change,
  get,
  profile,
  prefs,
  notices,
  failure,
  type Current,
} from '../services/live';
import { ui } from '../locales/ui';
import { Button } from '../components/ui/buttons';
import { Dialog } from '../components/ui/feedback/Dialog';
export default function Session({ children }: { children: ReactNode }) {
  const scans = useRepository();
  const [user, set] = useState<Current>();
  const [error, show] = useState('');
  const [warning, warn] = useState(false);
  const { i18n } = useTranslation();
  async function refresh(signal?: AbortSignal) {
    const [p, preferences, n] = await Promise.all([
      get('account/profile', profile, {}, signal),
      get('account/preferences', prefs, {}, signal),
      get('notifications', notices, {}, signal),
    ]);
    if (signal?.aborted) return;
    await i18n.changeLanguage(preferences.siteLanguage);
    scans.patch({
      member: { ...scans.member, profile: { ...p, photo: undefined }, preferences },
      notices: n.items.map((v) => ({
        ...v,
        description: new Date(v.time).toLocaleString(),
        icon: 'ShieldCheck' as const,
      })),
    });
  }
  const boot = useEffectEvent(async (signal: AbortSignal) => {
    try {
      const current = await identity.current(undefined, signal);
      if (current.stage === 'active') await refresh(signal);
      if (!signal.aborted) set(current);
    } catch (e) {
      if (!signal.aborted) show(failure(e));
    }
  });
  useEffect(() => {
    const c = new AbortController();
    queueMicrotask(() => {
      if (!c.signal.aborted) void boot(c.signal);
    });
    return () => c.abort();
  }, []);
  function perform(task: () => Promise<void>) {
    show('');
    void task().catch((e) => show(failure(e)));
  }
  function logout() {
    perform(async () => {
      await identity.logout();
      location.replace('/signed-out');
    });
  }
  useEffect(() => {
    if (user?.stage !== 'active') return;
    function tick() {
      if (user?.stage !== 'active') return;
      const left = user.until - Date.now();
      if (left <= 0) location.replace('/session-expired');
      warn(left < 120000);
    }
    const timer = setInterval(tick, 1000);
    function check() {
      void identity
        .current()
        .then((next) => {
          if (
            next.stage !== 'active' ||
            user?.stage !== 'active' ||
            next.id !== user.id ||
            next.role !== user.role
          )
            location.reload();
          else set(next);
        })
        .catch((e) => show(failure(e)));
    }
    window.addEventListener('focus', check);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [user]);
  return (
    <>
      {error && (
        <div role="alert">
          {ui(error)} <Button onClick={() => location.reload()}>Retry</Button>
        </div>
      )}
      {!user ? (
        !error && <p role="status">{ui('Loading…')}</p>
      ) : (
        <SessionContext.Provider
          value={{
            session: user,
            update: () => {
              throw Error('Live sessions require server authentication');
            },
            server: {
              logout,
              mfa: user.stage === 'active' && user.twoFactorEnabled,
              refresh,
              language: (siteLanguage) =>
                perform(async () => {
                  await change('account/preferences', { siteLanguage }, 'PATCH');
                  await refresh();
                }),
              read: (id) =>
                perform(async () => {
                  await change('notifications', { ids: id ? [id] : 'all', unread: false }, 'PATCH');
                  await refresh();
                }),
            },
          }}
        >
          <ScanContext.Provider value={scans}>{children}</ScanContext.Provider>
          {warning && (
            <Dialog
              copy={{
                title: 'Your session is about to expire',
                description: 'Stay signed in to continue.',
                cancel: 'Stay signed in',
                confirm: 'Log out',
              }}
              onConfirm={logout}
              onCancel={() =>
                perform(async () => {
                  set(await identity.extend());
                  warn(false);
                })
              }
            />
          )}
        </SessionContext.Provider>
      )}
    </>
  );
}
