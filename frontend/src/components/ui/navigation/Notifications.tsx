import { ui, numberText } from '../../../locales/ui';
import { Icon, type IconSize } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import { Button, IconButton } from '../buttons';
import { Popover, type TriggerProps } from './Popover';
import './navigation.css';

export type Notice = {
  id: string;
  title: string;
  description?: string;
  time?: string;
  icon: IconName;
  iconSize?: Extract<IconSize, 16 | 24>;
  unread: boolean;
};
export function NotificationTrigger({
  ref,
  open,
  controls,
  onClick,
  count,
  unread,
}: TriggerProps & { count?: number; unread?: boolean }) {
  return (
    <div className="sn-bell">
      <IconButton
        icon="Bell"
        appearance="ghost"
        ref={ref}
        aria-expanded={open}
        aria-controls={controls}
        aria-label={
          ui('Notifications') +
          (count
            ? ', ' + ui('{{total}} unread', { total: numberText(count) })
            : unread
              ? ', ' + ui('unread')
              : '')
        }
        onClick={onClick}
      />
      {count ? (
        <span aria-hidden className="sn-number ss-type-button-small">
          {count > 99 ? '99+' : count}
        </span>
      ) : (
        unread && <span className="sn-dot" />
      )}
    </div>
  );
}
export function NotificationItem({
  notice,
  onRead,
}: {
  notice: Notice;
  onRead: (id: string) => void;
}) {
  const { id, title, description, time, icon, iconSize = 16, unread } = notice;
  return (
    <button
      type="button"
      className="sn-control sn-notice"
      data-unread={unread}
      onClick={() => onRead(id)}
    >
      <span className="sn-notice-icon">
        <Icon name={icon} size={iconSize} />
      </span>
      <span className="sn-copy sn-grow">
        <span className={unread ? 'ss-type-button-default' : 'ss-type-label-default'}>
          {ui(title)}
        </span>
        {description && (
          <span className="ss-type-body-small text-ss-text-secondary">{ui(description)}</span>
        )}
        {(time || unread) && (
          <span className="sn-time ss-type-caption-default text-ss-text-secondary">
            {time}
            {unread && <span className="ss-type-button-small">{ui('Unread')}</span>}
          </span>
        )}
      </span>
      {unread && <span className="sn-dot" />}
    </button>
  );
}
export type Inbox = {
  notices: readonly Notice[];
  onRead: (id: string) => void;
  onReadAll: () => void;
};
export function NotificationMenu({ notices, onRead, onReadAll }: Inbox) {
  return (
    <div className="sn-panel sn-inbox">
      <div className="sn-inbox-heading">
        <h3 className="ss-type-heading-h4">{ui('Notifications')}</h3>
        {notices.length > 0 && (
          <Button appearance="link" disabled={!notices.some((n) => n.unread)} onClick={onReadAll}>
            Mark all as read
          </Button>
        )}
      </div>
      <hr />
      {notices.length ? (
        notices.map((n) => <NotificationItem key={n.id} notice={n} onRead={onRead} />)
      ) : (
        <div className="sn-caught-up">
          <Icon name="Bell" size={24} />
          <span className="ss-type-button-default">{ui("You're all caught up")}</span>
          <span className="ss-type-body-small text-ss-text-secondary">
            {ui('New notifications will appear here.')}
          </span>
        </div>
      )}
    </div>
  );
}
export function NotificationControl(props: Inbox) {
  return (
    <Popover
      label="Notifications"
      trigger={(trigger) => (
        <NotificationTrigger {...trigger} count={props.notices.filter((n) => n.unread).length} />
      )}
    >
      {() => <NotificationMenu {...props} />}
    </Popover>
  );
}
