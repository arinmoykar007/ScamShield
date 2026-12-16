import { useState } from 'react';
import { NavigationSpecimen } from './NavigationSpecimen';
import { examples, navigationGroups, type Example } from './navigationInventory';
import './navigation-gallery.css';

function Sample({ item }: { item: Example }) {
  const [result, setResult] = useState('');
  const title = Object.entries(item)
    .filter(([key]) => key !== 'node' && key !== 'family')
    .map(([key, value]) => (key === 'items' ? value + ' items' : value))
    .join(' · ');
  const dark = [
    'SidebarItem',
    'SidebarToggle',
    'SidebarHeader',
    'SidebarGroup',
    'SidebarFooter',
  ].includes(item.family);
  return (
    <div className="sg-sample" data-node={item.node}>
      <div className="ss-type-label-small text-ss-text-secondary">{title}</div>
      <div
        className={dark ? 'sg-stage sn-dark' : 'sg-stage'}
        data-sample={'state' in item ? item.state : undefined}
        data-mode={'mode' in item ? item.mode : undefined}
      >
        <NavigationSpecimen item={item} onAction={setResult} />
      </div>
      {result && (
        <output className="ss-type-caption-default text-ss-text-secondary">
          Demo only · {result}
        </output>
      )}
    </div>
  );
}
export function NavigationGallery() {
  return (
    <div className="sg-gallery">
      <div className="sg-intro">
        <h2 className="ss-type-heading-h2">Sidebar &amp; navigation</h2>
        <p className="ss-type-body-small text-ss-text-secondary">
          102 component examples and four temporary workspace previews. All accounts, notifications
          and actions are simulated. Admin mode grants no access.
        </p>
        <nav aria-label="Navigation examples" className="ss-type-label-default">
          {[
            'UserSidebar',
            'Breadcrumb',
            'AccountMenu',
            'NotificationMenu',
            'PublicHeader',
            'Topbar',
            'AppShell',
          ].map((id) => (
            <a key={id} href={'#sg-' + id}>
              {id}
            </a>
          ))}
        </nav>
      </div>
      {navigationGroups.map(({ family, variants }) => (
        <section id={'sg-' + family} data-nav={family} key={family}>
          <h2 className="ss-type-heading-h3">
            {family}{' '}
            <span className="ss-type-label-small text-ss-text-secondary">· {variants.length}</span>
          </h2>
          {family === 'Topbar' && (
            <p className="ss-type-body-small text-ss-text-secondary">
              Open examples show the original panel positions. Focus or click a toolbar control to
              try the live panels.
            </p>
          )}
          <div className="sg-grid">
            {examples
              .filter((item) => item.family === family)
              .map((item) => (
                <Sample item={item} key={item.node} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
