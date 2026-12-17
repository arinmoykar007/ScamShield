import { ui } from '../../locales/ui';
import { useEffect, useState, useRef } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSession } from '../../context/session';
import { type AuthId, overview } from '../../routes/manifest';
import { guest, active } from '../../services/demo';
import { OTPField, LanguageSelect } from '../../components/ui/forms';
import { Icon } from '../../components/shared/brand/Icon';
import { Button } from '../../components/ui/buttons';
import { BrandLogo } from '../../components/shared/brand/BrandLogo';
import { ActionLink } from '../../layouts/PublicLayout';
import { Credentials } from './Credentials';

function Verify() {
  const { session, service, update } = useSession();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  if (session.stage !== 'challenge') return <Navigate replace to="/login" />;
  return (
    <>
      <header>
        <h1>{ui('Administrator verification')}</h1>
        <p>{ui('Simulated second factor. Use the fictional code 123456.')}</p>
      </header>
      <form
        className="auth-form"
        ref={form}
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          const ok = await service!.verify(String(new FormData(e.currentTarget).get('code')));
          if (!form.current) return;
          if (ok) {
            update(active('admin'));
            navigate('/admin', { replace: true });
          } else {
            setError('Incorrect demo code. Try again.');
            setBusy(false);
            form.current.querySelector('input')?.focus();
          }
        }}
      >
        <OTPField
          label="Verification code"
          name="code"
          description="Enter six demo digits."
          error={error || undefined}
        />
        <Button type="submit" loading={busy}>
          Verify
        </Button>
        <Button
          appearance="link"
          onClick={() => {
            update(guest);
            navigate('/login', { replace: true });
          }}
        >
          Cancel
        </Button>
      </form>
    </>
  );
}
function Sent() {
  const { service } = useSession();
  const [cooldown, setCooldown] = useState(30);
  const [resent, setResent] = useState(false);
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);
  return (
    <>
      <Icon name="Mail" size={32} />
      <header>
        <h1>{ui('Check your email')}</h1>
        <p>
          If your email is registered with ScamShield, you'll receive a password reset link. Open
          the link in your email to create a new password.
        </p>
      </header>
      <div className="demo-note" role="status">
        {resent ? 'Demo link refreshed. ' : ''}Simulation only. No email was sent. Open the local
        email preview below.
      </div>
      <ActionLink to="/reset-email">Open email app</ActionLink>
      <div className="auth-next">
        Didn’t receive an email?{' '}
        <Button
          appearance="link"
          disabled={!!cooldown}
          onClick={async () => {
            setCooldown(30);
            await service!.recover();
            setResent(true);
          }}
        >
          Resend link{cooldown ? ' (' + cooldown + 's)' : ''}
        </Button>
      </div>
      <aside className="auth-note">
        <strong>Can’t find the email?</strong>Check your spam or junk folder. Never share your reset
        link with anyone.
      </aside>
    </>
  );
}
function Email() {
  return (
    <article className="email-card">
      <small>EMAIL PREVIEW / Subject: Reset your ScamShield password</small>
      <BrandLogo variant="horizontal-light" height={40} />
      <b>PASSWORD RESET REQUEST</b>
      <h1>{ui('Create a new password')}</h1>
      <p>
        We received a request to reset your ScamShield password. If you made this request, use the
        secure link below to choose a new password.
      </p>
      <ActionLink to="/reset-password">Create new password</ActionLink>
      <p>
        If you did not request a password reset, you can ignore this email. Your password will
        remain unchanged.
      </p>
      <div className="auth-note">
        <strong>{ui('Keep your account secure')}</strong>Never forward or share your password reset
        link.
      </div>
      <p>ScamShield · Think before you trust.</p>
      <Link to="/login" className="site-link">
        Back to log in
      </Link>
    </article>
  );
}
function Welcome() {
  const { i18n } = useTranslation();
  return (
    <>
      <header>
        <b>{ui('WELCOME TO SCAMSHIELD')}</b>
        <h1>{ui("You're ready to get started.")}</h1>
        <p>{ui('Explore your workspace and choose how you want to receive explanations.')}</p>
      </header>
      {['Scan suspicious content', 'Understand warning indicators', 'Take informed action'].map(
        (title, i) => (
          <div key={title}>
            <strong>
              0{i + 1} · {ui(title)}
            </strong>
            <p>
              {ui(
                [
                  'Review messages, emails, screenshots and links.',
                  'See the reasons behind a risk score.',
                  'Follow safety guidance and verify independently.',
                ][i],
              )}
            </p>
          </div>
        ),
      )}
      <LanguageSelect
        label="Preferred explanation language"
        value={i18n.language}
        onValueChange={(l) => void i18n.changeLanguage(l)}
        description="Demo only. Partial translation with English fallback."
      />
      <ActionLink to="/dashboard">Get started</ActionLink>
      <Link to="/dashboard">{ui('Skip for now')}</Link>
      <aside className="auth-note">
        <strong>{ui('Your privacy matters')}</strong>
        {ui('Remove sensitive information before submitting content.')}
      </aside>
    </>
  );
}
export default function AuthPage({ id }: { id: AuthId }) {
  const { session } = useSession();
  if (id === 'welcome')
    return session.stage === 'active' && session.role === 'user' ? (
      <Welcome />
    ) : (
      <Navigate replace to="/login" />
    );
  if (session.stage === 'active') return <Navigate replace to={overview(session.role)} />;
  if (id === 'verify') return <Verify />;
  if (id === 'sent') return <Sent />;
  if (id === 'email') return <Email />;
  if (id === 'login' || id === 'register' || id === 'forgot' || id === 'reset')
    return <Credentials id={id} />;
  const expired = id === 'expired',
    success = id === 'success';
  return (
    <>
      <Icon name={expired ? 'Clock' : 'CircleCheck'} size={32} />
      <header>
        <h1>
          {ui(
            expired
              ? 'Your session has expired'
              : success
                ? 'Password updated'
                : 'You’re signed out',
          )}
        </h1>
        <p>
          {ui(
            expired
              ? 'Your demo session has ended. Log in again to continue.'
              : success
                ? 'Simulated reset complete. No real password has been changed.'
                : 'Your demo session has ended. Thank you for using ScamShield.',
          )}
        </p>
      </header>
      <ActionLink to="/login">{success ? 'Log in' : 'Log in again'}</ActionLink>
      {success ? (
        <aside className="auth-note">
          <strong>{ui('Keep your account secure')}</strong>
          {ui('Never share your new password with anyone.')}
        </aside>
      ) : (
        <Link to="/">{ui('Back to home')}</Link>
      )}
    </>
  );
}
