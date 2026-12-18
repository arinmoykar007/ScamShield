import { ui } from '../../locales/ui';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PasswordField, TextField, PasswordStrength, Checkbox } from '../../components/ui/forms';
import { Button } from '../../components/ui/buttons';
import { Row } from '../../components/ui/layout/Layout';
import { active, demos } from '../../services/demo';
import { useSession } from '../../context/session';
import { destination } from '../../routes/manifest';

const copy = {
  login: ['Welcome back', 'Log in to your ScamShield account.', 'Log in'],
  register: ['Create your account', 'Start building safer digital habits.', 'Create account'],
  forgot: [
    'Forgot your password?',
    'Enter your account email to request a password reset link.',
    'Send reset link',
  ],
  reset: [
    'Create a new password',
    'Choose a strong password you haven’t used before.',
    'Reset password',
  ],
};
type Kind = keyof typeof copy;
function schema(id: Kind, live = false) {
  const create = id === 'register' || id === 'reset';
  const optional = z.string().optional();
  return z
    .object({
      name:
        id === 'register'
          ? z
              .string()
              .trim()
              .min(1, 'Enter your full name.')
              .max(live ? 100 : Infinity)
          : optional,
      email:
        id === 'reset'
          ? optional
          : z
              .string()
              .trim()
              .min(1, 'Enter your email address.')
              .pipe(z.email('Enter a valid email address.')),
      password:
        id === 'forgot'
          ? optional
          : z
              .string()
              .min(
                create ? (live ? 15 : 12) : 1,
                create
                  ? live
                    ? 'Use 15 to 128 characters.'
                    : 'Use at least 12 characters.'
                  : 'Enter your password.',
              )
              .max(live ? 128 : Infinity, 'Use at most 128 characters.'),
      confirm: optional,
      terms: z.boolean().optional(),
      remember: z.boolean().optional(),
    })
    .superRefine((v, ctx) => {
      if (create && v.password !== v.confirm)
        ctx.addIssue({ code: 'custom', path: ['confirm'], message: 'Passwords must match.' });
      if (id === 'register' && !v.terms)
        ctx.addIssue({
          code: 'custom',
          path: ['terms'],
          message: 'Accept the terms to create an account.',
        });
    });
}
export function Credentials({
  id,
  liveSubmit,
}: {
  id: Kind;
  liveSubmit?: (values: z.infer<ReturnType<typeof schema>>) => Promise<string | void>;
}) {
  const live = !!liveSubmit;
  const login = id === 'login',
    signup = id === 'register',
    reset = id === 'reset',
    create = signup || reset;
  const { service, update } = useSession();
  const navigate = useNavigate(),
    location = useLocation();
  const { t, i18n } = useTranslation();
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema(id, live)) });
  const password = useWatch({ control, name: 'password' }) ?? '';
  const strength = password.length < 12 ? 'weak' : password.length >= 16 ? 'strong' : 'fair';
  const [heading, description, submit] = copy[id];
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const send = async (values: z.infer<ReturnType<typeof schema>>) => {
    try {
      if (liveSubmit) {
        const message = await liveSubmit(values);
        if (message && mounted.current) setError('root', { message });
        return;
      }
      if (id === 'forgot') {
        await service!.recover();
        if (mounted.current) navigate('/reset-confirmation');
        return;
      }
      if (reset) {
        const ok = await service!.reset(values.password!);
        if (!mounted.current) return;
        if (ok) navigate('/reset-success', { replace: true });
        else setError('root', { message: 'This reset link is no longer valid.' });
        return;
      }
      const result = login
        ? await service!.login(values.email!, values.password!)
        : await service!.register();
      if (!mounted.current) return;
      if (result === 'challenge') {
        update({ stage: 'challenge' });
        navigate('/verify-admin', { replace: true });
        return;
      }
      update(active('user', values.remember), signup);
      const path = location.state?.from;
      const dest =
        typeof path === 'string' && /^\/[a-z0-9/-]+$/.test(path) && destination(path)
          ? path
          : undefined;
      navigate(signup ? '/welcome' : (dest ?? '/dashboard'), { replace: true });
    } catch (e) {
      setError('root', {
        message: e instanceof Error ? e.message : 'Something went wrong. Try again later.',
      });
      setValue('password', '');
      setValue('confirm', '');
    }
  };
  return (
    <>
      <header>
        <h1 lang={i18n.language}>{login ? t('welcome') : ui(heading)}</h1>
        <p>{ui(description)}</p>
      </header>
      <form
        className={'auth-form ' + id}
        onSubmit={(event) => void handleSubmit(send)(event)}
        noValidate
        autoComplete={live ? 'on' : 'off'}
      >
        {!live && (
          <div className="demo-note">
            {ui(
              login
                ? 'Demo only. Use fictional details.'
                : id === 'forgot'
                  ? 'Demo only. No email will be sent.'
                  : 'Demo only. Use fictional details and a made-up password.',
            )}
            {login && (
              <>
                <p>{ui('Choose a demo account, then enter any pretend password.')}</p>
                <div className="demo-buttons">
                  {(['user', 'admin'] as const).map((role) => (
                    <Button
                      key={role}
                      size="small"
                      appearance="outline"
                      onClick={() => {
                        setValue('email', demos[role], { shouldValidate: true });
                        setFocus('password');
                      }}
                    >
                      {role === 'admin' ? 'Admin demo' : 'User demo'}
                    </Button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        {Object.keys(errors).length > 0 && (
          <div role="alert">
            {ui(errors.root?.message ?? 'Check the highlighted fields and try again.')}
            {reset && errors.root && <Link to="/forgot-password"> Request a new reset link</Link>}
          </div>
        )}
        {signup && (
          <TextField
            {...register('name')}
            label="Full name"
            autoComplete={live ? 'name' : undefined}
            maxLength={live ? 100 : undefined}
            placeholder="Enter your full name"
            description="Use the name you prefer."
            error={errors.name?.message}
          />
        )}
        {!reset && (
          <TextField
            {...register('email')}
            label="Email address"
            type="email"
            autoComplete={live ? 'username' : undefined}
            maxLength={live ? 254 : undefined}
            placeholder="Enter your email"
            description={
              signup
                ? 'Use an email address you can access.'
                : 'Use the email associated with your account.'
            }
            error={errors.email?.message}
          />
        )}
        {id !== 'forgot' && (
          <PasswordField
            {...register('password')}
            label={reset ? 'New password' : 'Password'}
            autoComplete={live && login ? 'current-password' : 'new-password'}
            placeholder={reset ? 'Enter your new password' : 'Enter your password'}
            description={
              create
                ? live
                  ? 'Use 15 to 128 characters.'
                  : 'Use a unique password with at least 12 characters.'
                : 'Enter your account password.'
            }
            error={errors.password?.message}
          />
        )}
        {create && (
          <>
            {password && !live && (
              <PasswordStrength label={'Password strength · ' + strength} level={strength} />
            )}
            <PasswordField
              {...register('confirm')}
              autoComplete="new-password"
              label={reset ? 'Confirm new password' : 'Confirm password'}
              placeholder={reset ? 'Re-enter your new password' : 'Re-enter your password'}
              description="Make sure both passwords match."
              error={errors.confirm?.message}
            />
          </>
        )}
        {login && (
          <Row spread>
            <Checkbox
              {...register('remember')}
              label={live ? 'Stay signed in for one hour' : 'Remember me'}
              title={
                live
                  ? ui('Stay signed in for one hour')
                  : ui('Extend this tab’s demo session to one hour')
              }
              aria-description={
                live
                  ? ui('Stay signed in for one hour')
                  : ui('Extends this tab’s demo session to one hour. Reloading ends the session.')
              }
            />
            <Link to="/forgot-password">{ui('Forgot password?')}</Link>
          </Row>
        )}
        {signup && (
          <div>
            <Checkbox
              {...register('terms')}
              aria-invalid={!!errors.terms}
              aria-describedby={errors.terms ? 'consent-error' : undefined}
              label="I agree to the Terms of Use and Privacy Policy."
            />
            {errors.terms && (
              <p id="consent-error" role="alert">
                {ui(errors.terms.message ?? '')}
              </p>
            )}
          </div>
        )}
        <Button type="submit" fullWidth loading={isSubmitting}>
          {isSubmitting ? 'Please wait…' : submit}
        </Button>
      </form>
      <div className="auth-next">
        {ui(
          login
            ? "Don't have an account?"
            : signup
              ? 'Already have an account?'
              : reset
                ? 'Changed your mind?'
                : 'Remember your password?',
        )}{' '}
        <Link to={login ? '/signup' : '/login'}>
          {ui(login ? 'Sign up' : signup ? 'Log in' : 'Back to log in')}
        </Link>
      </div>
      <aside className="auth-note">
        <strong>{ui(signup ? 'Your privacy matters' : 'Keep your account secure')}</strong>
        {ui(
          live
            ? 'Never share your password.'
            : id === 'forgot'
              ? 'Never share your reset link or verification code with anyone.'
              : reset
                ? 'Use a unique password and never share it with anyone.'
                : 'Never share your password or verification code with anyone.',
        )}
      </aside>
    </>
  );
}
