import { ui } from '../locales/ui';
import { useEffectEvent, startTransition, useState, useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '../components/ui/feedback/Dialog';
import { createServices } from '../services/local';
import { guest, type Session } from '../services/demo';
import { ScanContext, useRepository } from '../features/scans/repository';
import { SessionContext } from './session';
export function SessionProvider({ children }: { children: ReactNode }) {
  const [{ auth: service, operations }] = useState(createServices);
  const [session, setSession] = useState<Session>(guest);
  // Match React Router transitions so guards observe the destination and new session together.
  const scans = useRepository(operations);
  function update(next: Session, newAccount = false) {
    startTransition(() => {
      scans.reset(
        next.stage === 'active' && next.role === 'user' && !newAccount,
        next.stage === 'active' && next.role === 'admin',
      );
      setLeft(undefined);
      setSession(next);
    });
  }
  const [left, setLeft] = useState<number>();
  const navigate = useNavigate();
  const expire = useEffectEvent(() => update(guest));
  useEffect(() => {
    if (session.stage !== 'active') return;
    function tick() {
      if (session.stage !== 'active') return;
      const seconds = Math.ceil((session.until - Date.now()) / 1000);
      setLeft(seconds <= 120 ? seconds : undefined);
      if (seconds <= 0) {
        expire();
        navigate('/session-expired', { replace: true });
      }
    }
    tick();
    const timer = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [session, navigate]);
  return (
    <SessionContext.Provider value={{ session, update, service }}>
      <ScanContext.Provider value={scans}>{children}</ScanContext.Provider>
      {session.stage === 'active' && left !== undefined && left > 0 && left <= 120 && (
        <Dialog
          copy={{
            title: 'Your session is about to expire',
            description: ui('Your demo session ends in {{time}}.', {
              time:
                String(Math.floor(left / 60)).padStart(2, '0') +
                ':' +
                String(left % 60).padStart(2, '0'),
            }),
            cancel: 'Stay signed in',
            confirm: 'Log out',
            closeLabel: 'Stay signed in',
          }}
          onCancel={() => {
            setLeft(undefined);
            setSession({ ...session, until: Date.now() + session.duration });
          }}
          onConfirm={() => {
            update(guest);
            navigate('/signed-out', { replace: true });
          }}
        />
      )}
    </SessionContext.Provider>
  );
}
