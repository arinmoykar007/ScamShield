import { ui } from '../locales/ui';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../components/shared/brand/BrandLogo';
import { publicPages, type PublicId, overview } from '../routes/manifest';
import { useSession } from '../context/session';
import { LanguageSelect } from '../components/ui/forms';
import { Container } from '../components/ui/layout/Layout';
import type { ReactNode } from 'react';
import './public.css';

export function ActionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="ss-button ss-button-default ss-button-primary ss-type-button-default">
      {typeof children === 'string' ? ui(children) : children}
    </Link>
  );
}
export function PublicLayout() {
  const { session } = useSession();
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const dash = session.stage === 'active' ? overview(session.role) : null;
  const nav: PublicId[] = ['home', 'features', 'process', 'awareness'];
  const footer: Record<string, PublicId[]> = {
    Product: ['features', 'process'],
    Resources: ['awareness', 'help'],
    Company: ['about', 'contact', 'privacy'],
  };
  return (
    <div className="site">
      <a href="#content" className="skip">
        {ui('Skip to content')}
      </a>
      <header className="public-nav">
        <Container>
          <Link to="/">
            <BrandLogo variant="horizontal-light" height={46} />
          </Link>
          <nav aria-label={ui('Public pages')} lang={i18n.language}>
            {nav.map((id) => (
              <NavLink key={id} to={publicPages[id][0]}>
                {t(publicPages[id][1])}
              </NavLink>
            ))}
            {dash ? (
              <ActionLink to={dash}>{ui('My workspace')}</ActionLink>
            ) : (
              <>
                <Link to="/login">{t('Log in')}</Link>
                <ActionLink to="/signup">{t('Get started')}</ActionLink>
              </>
            )}
          </nav>
        </Container>
      </header>
      <main id="content" tabIndex={-1}>
        <Outlet />
        {['/', '/features', '/how-it-works', '/scam-awareness', '/about'].includes(pathname) && (
          <section className="cta">
            <Container>
              <h2>{ui('Stay one step ahead of scams.')}</h2>
              <p>{ui('Understand suspicious content before you act.')}</p>
              <ActionLink to={dash ?? '/signup'}>Get started</ActionLink>
            </Container>
          </section>
        )}
      </main>
      <footer>
        <Container>
          <div className="footer-links">
            <div>
              <strong>ScamShield</strong>
              <p>{ui('Think before you trust.')}</p>
              <LanguageSelect
                label="Language · partial translation"
                value={i18n.language}
                onValueChange={(l) => void i18n.changeLanguage(l)}
              />
            </div>
            {Object.entries(footer).map(([name, ids]) => (
              <div key={name}>
                <strong>{ui(name)}</strong>
                {ids.map((id) => (
                  <Link key={id} to={publicPages[id][0]}>
                    {ui(publicPages[id][1])}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className="footer-end">{ui('ScamShield · Portfolio project')}</div>
        </Container>
      </footer>
    </div>
  );
}
