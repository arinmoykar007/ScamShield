import { ui } from '../../../locales/ui';
import { useState } from 'react';
import { Icon } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import { BrandLogo } from '../../shared/brand/BrandLogo';
import { Button } from '../buttons';
import { LanguageSelect } from '../forms';
import { AccountControl, type Identity } from './Account';
import { NotificationControl, type Inbox } from './Notifications';
import './navigation.css';

export type Crumb = { label: string; icon?: IconName; disabled?: boolean };
export function BreadcrumbItem({
  label,
  icon,
  current,
  disabled,
  separator,
  onClick,
}: Crumb & { current?: boolean; separator?: boolean; onClick?: () => void }) {
  return (
    <span className="sn-crumb ss-type-label-default">
      {icon && <Icon name={icon} size={16} />}
      {current ? (
        <span className="sn-control" aria-current="page">
          {label}
        </span>
      ) : (
        <button type="button" className="sn-control" onClick={onClick} disabled={disabled}>
          {label}
        </button>
      )}
      {separator && <Icon name="ChevronRight" size={16} />}
    </span>
  );
}
export function Breadcrumb({
  items,
  overflow = false,
  onSelect,
}: {
  items: readonly Crumb[];
  overflow?: boolean;
  onSelect: (index: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const collapse = overflow && items.length >= 5;
  return (
    <nav aria-label={ui('Breadcrumb')} className="sn-crumbs">
      {items.map((item, i) => {
        if (collapse && !expanded && i > 1 && i < items.length - 3) return null;
        const last = i === items.length - 1;
        return (
          <span key={i} className="sn-crumb">
            {collapse && i === 1 && (
              <>
                <button
                  className="sn-control ss-type-label-default"
                  type="button"
                  aria-label={ui(expanded ? 'Hide intermediate pages' : 'Show intermediate pages')}
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  …
                </button>
                <Icon name="ChevronRight" size={16} />
              </>
            )}
            {(!collapse || expanded || i !== 1) && (
              <BreadcrumbItem
                {...item}
                current={last}
                separator={!last}
                onClick={() => onSelect(i)}
              />
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function PublicLink({
  label,
  active,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="sn-control sn-link ss-type-label-default"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
type PublicProps = {
  links: readonly string[];
  active: string;
  onAction: (label: string) => void;
  user?: Identity;
};
export function PublicHeader({ links, active, user, onAction }: PublicProps) {
  return (
    <header className="sn-public">
      <BrandLogo variant="horizontal-light" height={37} />
      <nav aria-label={ui('Public pages')}>
        {links.map((label) => (
          <PublicLink
            key={label}
            label={label}
            active={active === label}
            onClick={() => onAction(label)}
          />
        ))}
      </nav>
      <div className="sn-auth">
        {user ? (
          <>
            <Button onClick={() => onAction('Go to dashboard')}>Go to dashboard</Button>
            <AccountControl user={user} compact onAction={onAction} />
          </>
        ) : (
          <>
            <Button appearance="ghost" onClick={() => onAction('Sign in')}>
              Sign in
            </Button>
            <Button onClick={() => onAction('Get started')}>Get started</Button>
          </>
        )}
      </div>
    </header>
  );
}
type TopProps = Inbox & {
  user: Identity;
  items: readonly Crumb[];
  title?: string;
  language: string;
  onLanguage: (language: string) => void;
  onAction: (label: string) => void;
};
export function Topbar({ user, items, title, language, onLanguage, onAction, ...inbox }: TopProps) {
  return (
    <header className="sn-top">
      <div className="sn-trail">
        <Breadcrumb items={items} overflow onSelect={(i) => onAction(items[i].label)} />
        {title && <span className="ss-type-heading-h3">{title}</span>}
      </div>
      <div className="sn-tools">
        <div className="sn-language">
          <LanguageSelect value={language} onValueChange={onLanguage} />
        </div>
        <NotificationControl {...inbox} />
        <AccountControl user={user} onAction={onAction} />
      </div>
    </header>
  );
}
