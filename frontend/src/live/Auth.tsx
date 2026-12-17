import { z } from 'zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authPages, overview, type AuthId } from '../routes/manifest';
import { useSession } from '../context/session';
import { change, identity } from '../services/live';
import { ui } from '../locales/ui';
import { Field, Resource, Task } from './Controls';
const delivery = z.object({ mode: z.enum(['development', 'configured', 'unavailable']) });
export default function Auth({ id }: { id: AuthId }) {
  const { session, server } = useSession();
  const nav = useNavigate();
  if (session.stage === 'active') return <Navigate to={overview(session.role)} replace />;
  if (session.stage === 'challenge')
    return (
      <>
        <h1>{ui('Two-factor authentication')}</h1>
        <Task
          title="Verify"
          submit={async ({ code }) => {
            await change('auth/challenge', { code });
            location.replace('/login');
          }}
        >
          <Field
            label="Authenticator or recovery code"
            name="code"
            type="password"
            autoComplete="one-time-code"
          />
        </Task>
        <button onClick={server?.logout}>{ui('Cancel')}</button>
      </>
    );
  const login = id === 'login',
    register = id === 'register',
    verify = id === 'welcome',
    forgot = id === 'forgot',
    reset = id === 'reset' || id === 'sent';
  return (
    <>
      <h1 className="ss-type-display-small">
        {ui(verify ? 'Verify your email' : reset ? 'Create a new password' : authPages[id][1])}
      </h1>
      {(register || verify || forgot || reset) && (
        <Resource path="auth/delivery" schema={delivery}>
          {(d) => (
            <p className="demo-note">
              {d.mode === 'development'
                ? 'Development only. No email is sent. Use the private verification or reset code in the server outbox.'
                : d.mode === 'unavailable'
                  ? 'Email delivery unavailable. Registration and recovery are restricted.'
                  : 'Delivery depends on the configured sender. Check your inbox if eligible.'}
            </p>
          )}
        </Resource>
      )}
      {(register || verify || login || forgot || reset) && (
        <Task
          title={
            login
              ? 'Log in'
              : register
                ? 'Create account'
                : verify
                  ? 'Verify email'
                  : forgot
                    ? 'Request reset'
                    : 'Reset password'
          }
          submit={async (v) => {
            if (login) {
              await identity.login({
                email: v.email,
                password: v.password,
                remember: !!v.remember,
              });
              location.replace('/login');
              return;
            }
            if (register)
              await change('auth/register', {
                name: v.name,
                email: v.email,
                password: v.password,
                acceptedTerms: true,
              });
            else if (verify) await change('auth/verify', v);
            else if (forgot) await change('auth/recover', v);
            else await change('auth/reset', v);
            nav(
              register
                ? '/welcome'
                : forgot
                  ? '/reset-confirmation'
                  : reset
                    ? '/reset-success'
                    : '/login',
            );
          }}
        >
          {register && <Field name="name" label="Full name" maxLength={100} />}
          {(login || register || forgot) && (
            <Field name="email" label="Email address" type="email" autoComplete="email" />
          )}
          {(verify || reset) && (
            <Field
              name={verify ? 'code' : 'proof'}
              label={verify ? 'Verification code' : 'Reset code'}
              type="password"
              autoComplete="one-time-code"
            />
          )}
          {!forgot && (
            <Field
              name="password"
              label={login ? 'Password' : 'Password (15–128 characters)'}
              minLength={login ? 1 : 15}
              maxLength={128}
              autoComplete={login || verify ? 'current-password' : 'new-password'}
            />
          )}
          {login && <Field name="remember" type="checkbox" label="Stay signed in for one hour" />}
          {register && (
            <label>
              <input type="checkbox" required /> {ui('I agree to the')}{' '}
              <Link to="/privacy">{ui('Terms of Use')}</Link>
            </label>
          )}
        </Task>
      )}
      {verify && (
        <Task
          title="Resend verification"
          submit={async (v) => {
            await change('auth/resend', v);
            return 'Request accepted if eligible.';
          }}
        >
          <Field name="email" type="email" label="Email address" />
        </Task>
      )}
      {login ? (
        <div className="auth-next">
          <Link to="/forgot-password">{ui('Forgot password?')}</Link> ·{' '}
          <Link to="/signup">{ui('Create account')}</Link> ·{' '}
          <Link to="/welcome">{ui('Verify email')}</Link>
        </div>
      ) : (
        <Link to="/login">{ui('Log in')}</Link>
      )}
    </>
  );
}
