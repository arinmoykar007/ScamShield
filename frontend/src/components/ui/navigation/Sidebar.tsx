import { ui } from '../../../locales/ui';
import { Icon, type IconSize } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import { BrandLogo } from '../../shared/brand/BrandLogo';
import { IconButton } from '../buttons';
import { Hint } from './Popover';
import './navigation.css';

export type Destination = {
  label: string;
  icon: IconName;
  iconSize?: Extract<IconSize, 20 | 24>;
  disabled?: boolean;
  count?: number;
  unread?: boolean;
  chevron?: boolean;
  hideLabel?: boolean;
};
type Mode = { collapsed: boolean };
type Toggle = Mode & { onToggle: () => void };
type Selection = Mode & { active: string; onSelect: (label: string) => void };
export function SidebarItem({
  label,
  icon,
  iconSize = 20,
  disabled,
  count,
  unread,
  chevron,
  hideLabel,
  collapsed,
  active,
  onSelect,
}: Destination & Selection) {
  const current = active === label;
  const name =
    label + (count !== undefined ? ', ' + count : '') + (unread ? ', ' + ui('unread') : '');
  const render = (id?: string) => (
    <button
      type="button"
      className="sn-side-item ss-type-label-default"
      data-small={collapsed}
      disabled={disabled}
      aria-label={name}
      aria-describedby={id}
      aria-current={current ? 'page' : undefined}
      onClick={() => onSelect(label)}
    >
      <Icon name={icon} size={iconSize} />
      {!collapsed && (
        <>
          {!hideLabel && <span className="sn-grow">{label}</span>}
          {count !== undefined && <span className="sn-count ss-type-label-small">{count}</span>}
          {chevron && <Icon name="ChevronRight" size={16} />}
        </>
      )}
      {unread && <span className="sn-dot" />}
      {disabled && (
        <span className="sn-lock">
          <Icon name="Lock" size={16} />
        </span>
      )}
    </button>
  );
  return collapsed || hideLabel ? <Hint label={name}>{render}</Hint> : render();
}
export function SidebarToggle({ collapsed, onToggle }: Toggle) {
  return (
    <IconButton
      className="sn-toggle"
      appearance="inverse"
      aria-label={ui(collapsed ? 'Expand sidebar' : 'Collapse sidebar')}
      aria-expanded={!collapsed}
      icon={collapsed ? 'ChevronRight' : 'PanelLeftClose'}
      onClick={onToggle}
    />
  );
}
export function SidebarHeader({ collapsed, identity }: Mode & { identity?: string }) {
  return (
    <div className="sn-brand ss-type-label-small" data-small={collapsed}>
      <BrandLogo variant={collapsed ? 'icon' : 'horizontal-dark'} height={collapsed ? 32 : 36} />
      {identity && <span>{ui(identity)}</span>}
    </div>
  );
}
export type Group = { heading?: string; separator?: boolean; items: readonly Destination[] };
export function SidebarGroup({ items, heading, separator, ...selection }: Group & Selection) {
  return (
    <div className="sn-group" role="group" aria-label={heading ? ui(heading) : undefined}>
      {heading && !selection.collapsed && (
        <span className="sn-heading ss-type-button-small">{ui(heading)}</span>
      )}
      {separator && <hr />}
      {items.map((item) => (
        <SidebarItem key={item.label} {...item} {...selection} />
      ))}
    </div>
  );
}
export function SidebarFooter({
  account,
  separator = true,
  onToggle,
  ...selection
}: Selection & Toggle & { account?: Group; separator?: boolean }) {
  return (
    <div className="sn-footer">
      {separator && <hr />}
      {account && <SidebarGroup {...account} {...selection} />}
      <SidebarToggle collapsed={selection.collapsed} onToggle={onToggle} />
    </div>
  );
}
type Workspace = Selection &
  Toggle & { groups: readonly Group[]; identity?: string; label?: string };
function Sidebar({
  groups,
  identity,
  label,
  account,
  onToggle,
  ...selection
}: Workspace & { account?: Group }) {
  return (
    <nav
      className="sn-sidebar"
      aria-label={label ? ui(label) : undefined}
      data-small={selection.collapsed}
    >
      <div className="sn-stack">
        <SidebarHeader collapsed={selection.collapsed} identity={identity} />
        {groups.map((group, index) => (
          <SidebarGroup key={index} {...group} {...selection} />
        ))}
      </div>
      <SidebarFooter account={account} onToggle={onToggle} {...selection} />
    </nav>
  );
}
export function UserSidebar(props: Workspace & { account: Group }) {
  return <Sidebar label="User workspace" {...props} />;
}
export function AdminSidebar(props: Workspace) {
  return (
    <Sidebar
      label="Administration"
      identity={props.collapsed ? 'Admin' : 'Admin workspace'}
      {...props}
    />
  );
}
