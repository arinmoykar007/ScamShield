import { ui } from '../../../locales/ui';
import { useState } from 'react';
import { Icon, type IconSize } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import { Popover, type TriggerProps } from './Popover';
import './navigation.css';

type Size = 24 | 32 | 36 | 40 | 48;
export type Identity = {
  name: string;
  email: string;
  initials?: string;
  image?: string;
  secondary?: string;
};
type AvatarProps = Pick<Identity, 'name' | 'image' | 'initials'> & {
  size?: Size;
  content?: 'Initials' | 'Profile image' | 'Generic icon';
  status?: string;
  decorative?: boolean;
};
export function Avatar({
  name,
  initials,
  image,
  size = 36,
  content = image ? 'Profile image' : 'Initials',
  status,
  decorative,
}: AvatarProps) {
  const [failed, setFailed] = useState<string>();
  const letters =
    initials ??
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => Array.from(w)[0])
      .join('')
      .toUpperCase();
  const photo = content === 'Profile image' && (!image || failed !== image);
  return (
    <span
      className={'sn-avatar ' + (size <= 32 ? 'ss-type-button-small' : 'ss-type-button-default')}
      data-size={size}
      data-photo={photo}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative}
      aria-label={decorative ? undefined : name + (status ? ', ' + status : '')}
    >
      {photo ? (
        image ? (
          <img alt="" src={image} onError={() => setFailed(image)} />
        ) : (
          <Icon name="Image" size={size >= 40 ? 24 : 16} />
        )
      ) : content === 'Generic icon' || !letters ? (
        <Icon name="UserRound" size={size >= 40 ? 24 : size === 24 ? 16 : 20} />
      ) : (
        letters
      )}
      {status && <span className="sn-dot" />}
    </span>
  );
}

export function AccountTrigger({
  user,
  compact,
  ref,
  open,
  controls,
  onClick,
}: TriggerProps & { user: Identity; compact?: boolean }) {
  return (
    <button
      type="button"
      ref={ref}
      className="sn-control sn-account"
      aria-expanded={open}
      aria-controls={controls}
      aria-label={ui('Account') + ', ' + user.name + (user.secondary ? ', ' + user.secondary : '')}
      onClick={onClick}
    >
      <Avatar {...user} decorative />
      {!compact && (
        <span className="sn-identity ss-type-button-default">
          <span>{user.name}</span>
          {user.secondary && (
            <span className="ss-type-caption-default text-ss-text-secondary">{user.secondary}</span>
          )}
        </span>
      )}
      <Icon name="ChevronDown" size={16} />
    </button>
  );
}
type MenuProps = {
  label: string;
  icon?: IconName;
  iconSize?: Extract<IconSize, 20 | 24>;
  trailing?: IconName;
  description?: string;
  selected?: boolean;
  disabled?: boolean;
  destructive?: boolean;
  onClick: () => void;
};
export function MenuItem({
  label,
  icon,
  iconSize = 20,
  trailing,
  description,
  selected,
  disabled,
  destructive,
  onClick,
}: MenuProps) {
  return (
    <button
      type="button"
      className="sn-control sn-menu-item ss-type-label-default"
      disabled={disabled}
      data-danger={destructive}
      aria-pressed={selected}
      onClick={onClick}
    >
      {icon && <Icon name={icon} size={iconSize} />}
      <span className="sn-copy sn-grow">
        <span>{ui(label)}</span>
        {description && (
          <span className="ss-type-caption-default text-ss-text-secondary">{description}</span>
        )}
      </span>
      {selected ? <Icon name="Check" size={16} /> : trailing && <Icon name={trailing} size={16} />}
    </button>
  );
}
type AccountProps = { user: Identity; onAction: (action: string) => void };
export function AccountMenu({ user, onAction }: AccountProps) {
  return (
    <div className="sn-panel sn-account-menu">
      <div className="sn-account-info">
        <Avatar {...user} decorative />
        <div className="sn-copy">
          <span className="ss-type-button-default">{user.name}</span>
          <span className="ss-type-body-small text-ss-text-secondary">{user.email}</span>
        </div>
      </div>
      <hr />
      <MenuItem
        label="Profile"
        icon="UserRound"
        iconSize={24}
        onClick={() => onAction('Profile')}
      />
      <MenuItem label="Settings" icon="Settings" onClick={() => onAction('Settings')} />
      <hr />
      <MenuItem label="Sign out" icon="LogOut" destructive onClick={() => onAction('Sign out')} />
    </div>
  );
}
export function AccountControl({ user, compact, onAction }: AccountProps & { compact?: boolean }) {
  return (
    <Popover
      label="Account actions"
      trigger={(props) => <AccountTrigger {...props} user={user} compact={compact} />}
    >
      {(dismiss) => (
        <AccountMenu
          user={user}
          onAction={(label) => {
            dismiss();
            onAction(label);
          }}
        />
      )}
    </Popover>
  );
}
