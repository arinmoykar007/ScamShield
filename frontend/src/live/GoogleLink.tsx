import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ui } from '../locales/ui';
import { Panel, Button } from '../pages/member/Shared';
import { change, failure } from '../services/live';
import { Resource, Task } from './Controls';

const client = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const status = z.object({ enabled: z.boolean(), linked: z.boolean() });
const challenge = z.object({ nonce: z.string().regex(/^[a-f0-9]{64}$/), audience: z.string() });

function Picker({ nonce, done, cancel }: { nonce: string; done: () => void; cancel: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const { i18n } = useTranslation();
  const [error, show] = useState('');
  const [saving, setSaving] = useState(false);
  const complete = useEffectEvent(done);
  useEffect(() => {
    let submitted = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => show('Google linking expired. Start again.'), 300000);
    function receive(e: MessageEvent) {
      if (
        e.origin !== location.origin ||
        !frame.current ||
        e.source !== frame.current.contentWindow ||
        submitted
      )
        return;
      if (e.data?.type === 'failed') show('Google linking is unavailable.');
      if (e.data?.type !== 'credential' || typeof e.data.credential !== 'string') return;
      submitted = true;
      clearTimeout(timer);
      setSaving(true);
      void change('auth/google/link', { credential: e.data.credential }, 'POST', controller.signal)
        .then(() => {
          if (!controller.signal.aborted) complete();
        })
        .catch((e) => {
          if (!controller.signal.aborted) {
            show(failure(e));
            setSaving(false);
          }
        });
    }
    window.addEventListener('message', receive);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener('message', receive);
    };
  }, []);
  return (
    <>
      {error ? (
        <p role="alert">{ui(error)}</p>
      ) : saving ? (
        <p role="status">{ui('Processing…')}</p>
      ) : (
        <iframe
          ref={frame}
          title={ui('Link Google account')}
          src="/google-link.html"
          width="100%"
          height="64"
          onLoad={() =>
            frame.current?.contentWindow?.postMessage(
              { type: 'init', nonce, client, language: i18n.language },
              location.origin,
            )
          }
        />
      )}
      {!saving && (
        <Button appearance="outline" onClick={cancel}>
          Cancel
        </Button>
      )}
    </>
  );
}
export function GoogleLink({ children }: { children: ReactNode }) {
  const [nonce, setNonce] = useState('');
  const [confirm, setConfirm] = useState(false);
  return (
    <Resource path="auth/google" schema={status}>
      {({ linked, enabled }, reload) => {
        function reset() {
          setNonce('');
          setConfirm(false);
        }
        function done() {
          reset();
          reload();
        }
        if (!linked && (!client || !enabled)) return null;
        return (
          <Panel title="Google account">
            <p role="status">
              {ui(linked ? 'Google account linked.' : 'No Google account linked.')}
            </p>
            <p>
              {ui(
                'Optional linking does not change login, verify age or grant AI access. Eligible scans still require consent.',
              )}
            </p>
            {linked && !confirm ? (
              <Button appearance="outline" onClick={() => setConfirm(true)}>
                Unlink Google account
              </Button>
            ) : nonce ? (
              <Picker nonce={nonce} done={done} cancel={reset} />
            ) : (
              <>
                <p>
                  {ui(
                    linked
                      ? 'Remove this link and revoke any AI access that depends on it?'
                      : 'Confirm your identity to load Google’s account chooser. Only a coded account identifier is kept.',
                  )}
                </p>
                <Task
                  key={String(linked)}
                  title={linked ? 'Confirm unlinking' : 'Link Google account'}
                  submit={async (values, signal) => {
                    if (linked) {
                      await change('auth/google/unlink', values, 'POST', signal);
                      done();
                    } else {
                      const value = challenge.parse(
                        await change('auth/google/start', values, 'POST', signal),
                      );
                      if (value.audience !== client) throw Error();
                      setNonce(value.nonce);
                    }
                    return false;
                  }}
                >
                  {children}
                </Task>
                {linked && (
                  <Button appearance="outline" onClick={reset}>
                    Cancel
                  </Button>
                )}
              </>
            )}
          </Panel>
        );
      }}
    </Resource>
  );
}
