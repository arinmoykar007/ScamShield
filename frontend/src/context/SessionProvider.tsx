import { startTransition, useState, useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '../components/ui/feedback/Dialog';
import { createDemoService, guest, type Session } from '../services/demo';
import { SessionContext } from './session';
export function SessionProvider({ children }: { children: ReactNode }) {
  const [service] = useState(createDemoService);
  const [session, setSession] = useState<Session>(guest);
  // Match React Router transitions so guards observe the destination and new session together.
  function update(next: Session) {
    startTransition(() => {
      setLeft(undefined);
      setSession(next);
    });
  }
  const [left, setLeft] = useState<number>();
  const navigate = useNavigate();
  useEffect(() => {
    if (session.stage !== 'active') return;
    function tick() {
      if (session.stage !== 'active') return;
      const seconds = Math.ceil((session.until - Date.now()) / 1000);
      setLeft(seconds <= 120 ? seconds : undefined);
      if (seconds <= 0) {
        update(guest);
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
      {children}
      {session.stage === 'active' && left !== undefined && left > 0 && left <= 120 && (
        <Dialog
          copy={{
            title: 'Your session is about to expire',
            description:
              'Your demo session ends in ' +
              String(Math.floor(left / 60)).padStart(2, '0') +
              ':' +
              String(left % 60).padStart(2, '0') +
              '.',
            cancel: 'Stay signed in',
            confirm: 'Log out',
            closeLabel: 'Stay signed in',
          }}
          onCancel={() => update({ ...session, until: Date.now() + session.duration })}
          onConfirm={() => {
            update(guest);
            navigate('/signed-out', { replace: true });
          }}
        />
      )}
    </SessionContext.Provider>
  );
}
