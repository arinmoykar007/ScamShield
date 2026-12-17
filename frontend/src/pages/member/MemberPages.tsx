import { ui } from '../../locales/ui';
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { useSession } from '../../context/session';
import { guest } from '../../services/demo';
import { useMember } from './useMember';
import { Community } from '../community/Community';
import { Learning } from '../learning/Learning';
import { Settings } from '../settings/Settings';
import '../../features/scans/scans.css';
import './member.css';
export default function MemberPages() {
  const { pathname } = useLocation();
  const { locked } = useMember(),
    { update } = useSession(),
    nav = useNavigate();
  const [status, set] = useState('loading');
  useEffect(() => {
    const timer = setTimeout(() => set(navigator.onLine ? 'ready' : 'offline'), 100);
    return () => clearTimeout(timer);
  }, []);
  const [, root, view = '', id = '', extra] = pathname.split('/');
  const learn = root === 'learning',
    settings = root === 'profile' || root === 'settings';
  const area = learn ? 'learning resources' : settings ? 'settings' : 'community';
  if (locked)
    return (
      <SharedState
        state={{
          kind: 'Success',
          title: locked,
          tone: 'brand',
          description: 'Local demo state cleared. No real account was changed.',
          action: 'Sign out',
        }}
        onAction={() => {
          update(guest);
          nav('/signed-out', { replace: true });
        }}
      />
    );
  if (status === 'loading')
    return (
      <SharedState
        state={{
          kind: 'Loading',
          title: 'Loading ' + area,
          description: 'Preparing your local workspace…',
          tone: 'brand',
        }}
      />
    );
  if (status === 'offline')
    return (
      <SharedState
        state={{
          kind: 'Error',
          tone: 'warning',
          title: 'Offline · ' + area + ' unavailable',
          description: 'Simulated connection failure. Reconnect and retry.',
          action: 'Retry',
        }}
        onAction={() => set(navigator.onLine ? 'ready' : 'offline')}
      />
    );
  const route = { root, view: extra !== undefined ? 'invalid' : view, id };
  return (
    <>
      {learn ? (
        <Learning {...route} />
      ) : settings ? (
        <Settings {...route} />
      ) : (
        <Community {...route} />
      )}
      <footer className="ss-type-caption-default">
        {ui(
          learn
            ? 'Illustrative learning progress · Fictional training only'
            : settings
              ? 'Session-only demo · No real account or security changes'
              : 'Fictional reports · No independent verification or external submission',
        )}
      </footer>
    </>
  );
}
