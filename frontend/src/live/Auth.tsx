import { z } from 'zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authPages, overview, type AuthId } from '../routes/manifest';
import { useSession } from '../context/session';
import { Credentials } from '../pages/auth/Credentials';
import { ApiError } from '../services/http';
import { PasswordField } from '../components/ui/forms';
import { change, identity, registerMember, failure } from '../services/live';
import { ui } from '../locales/ui';
import { Field, Resource, Task } from './Controls';
const delivery = z.object({ mode: z.enum(['configured', 'unavailable']) });
export default function Auth({ id }: { id: AuthId }) {
  const { session, server } = useSession();
  const nav = useNavigate();
  if (session.stage === 'active' && id !== 'welcome')
    return <Navigate to={overview(session.role)} replace />;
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

  if (id === 'login' || id === 'register')
    return (
      <Credentials
        id={id}
        liveSubmit={async (v) => {
          try {
            const result =
              id === 'register'
                ? await registerMember({
                    name: v.name!,
                    email: v.email!,
                    password: v.password!,
                    confirmPassword: v.confirm!,
                    acceptedTerms: !!v.terms,
                  })
                : await identity.login({
                    email: v.email!,
                    password: v.password!,
                    remember: !!v.remember,
                  });
            if (result.stage === 'guest') return 'Unable to start a session. Please log in.';
            location.replace(
              result.stage === 'challenge' ? '/verify-admin' : overview(result.role),
            );
          } catch (e) {
            if (e instanceof ApiError && e.status === 409)
              return 'Unable to create this account. Try logging in or use a different email.';
            if (e instanceof ApiError && e.status === 401) return 'Check your email and password.';
            return failure(e);
          }
        }}
      />
    );
  const forgot = id === 'forgot',
    reset = id === 'reset' || id === 'sent',
    verify = id === 'welcome';
  return (
    <>
      <h1 className="ss-type-display-small">
        {ui(verify ? 'Verify your email' : reset ? 'Create a new password' : authPages[id][1])}
      </h1>
      {(forgot || reset || verify) && (
        <Resource path="auth/delivery" schema={delivery}>
          {(d) =>
            d.mode === 'unavailable' ? (
              <p role="status">
                {ui(
                  verify
                    ? 'Email verification is currently unavailable.'
                    : 'Email password recovery is currently unavailable. No email has been sent.',
                )}
              </p>
            ) : (
              <>
                {reset && (
                  <p>
                    {ui(
                      'If eligible, use the latest reset code sent to your email within 15 minutes.',
                    )}
                  </p>
                )}
                <Task
                  title={forgot ? 'Request reset' : verify ? 'Verify email' : 'Reset password'}
                  submit={async (v) => {
                    await change(
                      forgot ? 'auth/recover' : verify ? 'auth/verify' : 'auth/reset',
                      v,
                    );
                    if (verify) location.replace('/login');
                    else nav(forgot ? '/reset-confirmation' : '/reset-success');
                  }}
                >
                  {forgot ? (
                    <Field name="email" label="Email address" type="email" autoComplete="email" />
                  ) : (
                    <>
                      <Field
                        name={verify ? 'code' : 'proof'}
                        label={verify ? 'Verification code' : 'Reset code'}
                        type="password"
                        autoComplete="one-time-code"
                      />
                      <PasswordField
                        required
                        name="password"
                        label={verify ? 'Password' : 'New password'}
                        description={verify ? undefined : 'Use 15 to 128 characters.'}
                        minLength={verify ? 1 : 15}
                        maxLength={128}
                        autoComplete={verify ? 'current-password' : 'new-password'}
                      />
                    </>
                  )}
                </Task>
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
              </>
            )
          }
        </Resource>
      )}
      <Link to="/login">{ui('Log in')}</Link>
    </>
  );
}
