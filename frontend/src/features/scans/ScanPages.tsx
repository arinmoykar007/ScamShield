import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { Dashboard, Notifications } from './Dashboard';
import { History } from './History';
import { Scanner } from './Scanner';
import { Result } from './Result';
import './scans.css';

function Collection({ history }: { history: boolean }) {
  const [state, set] = useState('loading');
  const name = history ? 'history' : 'dashboard';
  useEffect(() => {
    if (state !== 'loading') return;
    const timer = setTimeout(() => set(navigator.onLine ? 'ready' : 'error'), 120);
    return () => clearTimeout(timer);
  }, [state]);
  if (state === 'loading')
    return (
      <SharedState
        state={{
          kind: 'Loading',
          tone: 'brand',
          title: 'Loading your ' + name,
          description: 'Preparing this session…',
        }}
      />
    );
  if (state === 'error')
    return (
      <SharedState
        state={{
          kind: 'Error',
          tone: 'warning',
          title: 'Offline · ' + name + ' unavailable',
          description: 'Simulated connection error. Your session data has not changed.',
          action: 'Retry',
        }}
        onAction={() => set('loading')}
      />
    );
  return history ? <History /> : <Dashboard />;
}
export default function ScanPages() {
  const { pathname } = useLocation();
  switch (pathname) {
    case '/scan':
      return <Scanner />;
    case '/results':
      return <Result />;
    case '/notifications':
      return <Notifications />;
    default:
      return <Collection history={pathname === '/history'} />;
  }
}
