import { ui } from '../../../locales/ui';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { SharedState } from './SharedState';
export class Recovery extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="route-error">
        <SharedState
          state={{
            kind: 'Error',
            tone: 'error',
            title: 'Page unavailable',
            description:
              'This view could not be displayed. Retry the view or return using browser navigation.',
            action: 'Retry',
          }}
          onAction={() => this.setState({ failed: false })}
        />
      </main>
    );
  }
}
export function ConnectionNotice() {
  const [offline, set] = useState(() => !navigator.onLine);
  useEffect(() => {
    const update = () => set(!navigator.onLine);
    window.addEventListener('offline', update);
    window.addEventListener('online', update);
    return () => {
      window.removeEventListener('offline', update);
      window.removeEventListener('online', update);
    };
  }, []);
  return offline ? (
    <p className="scan-error" role="status">
      {ui('Offline · Keep this page open and reconnect before retrying.')}
    </p>
  ) : null;
}
