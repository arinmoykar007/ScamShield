import { ui } from '../../../locales/ui';
import { Announcement } from './Announcement';
import type { useToasts } from './useToasts';
import { IconButton } from '../buttons';
import type { Notice } from '../navigation/Notifications';
import '../../shared/data/data.css';
import './feedback.css';

export type Message = Pick<Notice, 'title'> & {
  description: string;
  lang?: string;
  dismissLabel?: string;
};
export type FeedbackMessage = Message & { tone: 'Success' | 'Error' | 'Warning' | 'Info' };
export type Update = Message & { tone: 'Read' | 'Unread' | 'Empty'; unreadLabel?: string };
type Props = (
  { kind: 'Toast' | 'Banner'; message: FeedbackMessage } | { kind: 'Item'; message: Update }
) &
  ({ preview: true; onDismiss?: never } | { preview?: false; onDismiss: () => void });

export function Notification({ kind, message, preview, onDismiss }: Props) {
  const { tone, lang, dismissLabel = 'Dismiss' } = message;
  const title = ui(message.title),
    description = ui(message.description);
  const urgent = tone === 'Error' || tone === 'Warning';
  const accessibleTitle =
    tone === 'Unread' ? ui(message.unreadLabel ?? 'Unread') + ' ' + title : title;
  return (
    <div
      className="sd-surface sf-panel sf-note"
      data-kind={kind}
      data-tone={tone}
      lang={lang}
      inert={preview}
    >
      <div className="sf-copy">
        {!preview && <Announcement urgent={urgent} text={accessibleTitle + ' ' + description} />}
        <h3
          className="ss-type-body-default"
          aria-label={tone === 'Unread' ? accessibleTitle : undefined}
        >
          {tone === 'Unread' && <span aria-hidden>● </span>}
          {title}
        </h3>
        <p className="ss-type-body-small">{description}</p>
      </div>
      {tone !== 'Empty' && (
        <IconButton
          className="sf-close"
          icon="X"
          appearance="ghost"
          aria-label={ui(dismissLabel) + ' ' + title}
          onClick={onDismiss}
        />
      )}
    </div>
  );
}

export function ToastViewport({ toasts }: { toasts: ReturnType<typeof useToasts> }) {
  const { current, dismiss } = toasts;
  return (
    <div className="sf-toasts">
      {current && (
        <Notification key={current.id} kind="Toast" message={current.message} onDismiss={dismiss} />
      )}
    </div>
  );
}
