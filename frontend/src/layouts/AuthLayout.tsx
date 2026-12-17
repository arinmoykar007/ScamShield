import { ui } from '../locales/ui';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { BrandLogo } from '../components/shared/brand/BrandLogo';
import { Icon } from '../components/shared/brand/Icon';
import { AuthPanels } from '../components/ui/layout/Layout';
import { authPages } from '../routes/manifest';
import './auth.css';
export function AuthLayout() {
  const { pathname } = useLocation();
  if (pathname === authPages.email[0])
    return (
      <main className="email-page">
        <Outlet />
      </main>
    );
  const home = ['/login', '/signup', '/signed-out', '/session-expired', '/welcome'].includes(
    pathname,
  );
  const brand = (
    <div className="auth-brand">
      <Link to="/">
        <BrandLogo variant="horizontal-dark" height={56} />
      </Link>
      <div>
        <h2>{ui('Think before you trust.')}</h2>
        <p>{ui('Understand suspicious content and make informed decisions.')}</p>
        {pathname === '/login' && (
          <ul>
            {[
              'Understand warning indicators',
              'Protect your personal information',
              'Verify suspicious requests independently',
            ].map((x) => (
              <li key={x}>
                <Icon name="ShieldCheck" size={24} />
                {ui(x)}
              </li>
            ))}
          </ul>
        )}
      </div>
      <small>{ui('Clarity. Privacy. Awareness.')}</small>
    </div>
  );
  return (
    <main className="auth">
      <a href="#auth-main" className="skip">
        {ui('Skip to content')}
      </a>
      <AuthPanels brand={brand}>
        <Link className="auth-back" to={home ? '/' : '/login'}>
          ← {ui(home ? 'Back to home' : 'Back to log in')}
        </Link>
        <div className="auth-body" id="auth-main" tabIndex={-1}>
          <Outlet />
        </div>
        <div className="auth-legal">
          <Link to="/privacy">{ui('Privacy Policy')}</Link> ·{' '}
          <Link to="/privacy#policy-4">{ui('Terms of Use')}</Link>
        </div>
      </AuthPanels>
    </main>
  );
}
