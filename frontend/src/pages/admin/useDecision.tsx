import { ui } from '../../locales/ui';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextArea } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import type { Change } from './model';
import { useAdmin } from './useAdmin';
export function useDecision() {
  const feedbackId = useId();
  const { commit } = useAdmin(),
    nav = useNavigate();
  const [reason, set] = useState(''),
    [pending, ask] = useState<{ change: Change; back?: string }>(),
    [error, warn] = useState(''),
    [result, say] = useState('');
  type Intent<T> = T extends Change ? Omit<T, 'reason'> : never;
  function request(change: Intent<Change>, back?: string) {
    if (!reason.trim()) return warn('Enter an administrative reason.');
    warn('');
    ask({ change: { ...change, reason }, back });
  }
  const missingReason = error === 'Enter an administrative reason.';
  return {
    request,
    warn,
    field: (
      <TextArea
        size="compact"
        required
        aria-invalid={missingReason || undefined}
        aria-describedby={missingReason ? feedbackId : undefined}
        maxLength={250}
        label="Reason for action"
        placeholder="Enter administrative reason"
        value={reason}
        onChange={(e) => {
          set(e.target.value);
          warn('');
          say('');
        }}
      />
    ),
    feedback: (
      <>
        {error && (
          <p id={feedbackId} role="alert">
            {ui(error)}
          </p>
        )}
        {result && <p role="status">{ui(result)}</p>}
        {pending && (
          <Dialog
            copy={{
              title: ui(pending.change.action) + '?',
              description:
                ui(
                  'Simulation only. This updates the local record and creates an audit entry. Reason:',
                ) +
                ' ' +
                reason,
              cancel: 'Cancel',
              confirm: 'Confirm action',
              destructive: /suspend|reject|remove|archive|unpublish|disable/i.test(
                pending.change.action,
              ),
            }}
            failureMessage="Action unavailable. Reconnect and retry or cancel to keep editing."
            onCancel={() => ask(undefined)}
            onConfirm={() => {
              commit(pending.change);
              ask(undefined);
              set('');
              say('Local change recorded in audit log.');
              if (pending.back) nav(pending.back, { state: { saved: true } });
            }}
          />
        )}
      </>
    ),
  };
}
