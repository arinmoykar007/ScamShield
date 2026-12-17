import { useState } from 'react';
import { PasswordField, PasswordStrength, OTPField, Checkbox } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { useScans, createRepository } from '../../features/scans/repository';
import { Panel, Note, Button, Row, Go } from '../member/Shared';
import { useMember } from '../member/useMember';
const demo = 'demo-example';
export function Security({ view }: { view: string }) {
  const { two, devices, update, passwordDemo, pendingEmail } = useMember();
  const { patch } = useScans();
  const [status, say] = useState(''),
    [ready, set] = useState(false),
    [confirm, ask] = useState(''),
    [otp, key] = useState(0);
  const account = view === 'account';
  function action() {
    if (account) {
      const fresh = createRepository();
      patch({
        ...fresh,
        member: {
          ...fresh.member,
          locked:
            confirm === 'Deactivate' ? 'Deactivation simulated' : 'Deletion request simulated',
        },
      });
    } else if (view === 'two') {
      update({ two: false });
      say('Demo 2FA disabled.');
    } else {
      update({ devices: devices.filter((d) => d !== confirm && confirm !== 'all') });
      say('Session revocation simulated. No remote device was affected.');
    }
    ask('');
  }
  return (
    <>
      <Note title="Security simulation" tone="warning">
        Never enter real credentials. Use <strong>{demo}</strong> for the current password. Codes
        and actions apply only to this demo.
      </Note>
      {view === 'security' ? (
        <>
          <Panel title="Account security">
            <strong>{pendingEmail ? 'Email verification pending' : 'Email verified'} · Demo</strong>
            <p>
              {passwordDemo
                ? 'Password update simulated this session.'
                : 'Password last updated 10 Dec 2026 · Example'}
            </p>
            <strong>Two-factor authentication</strong>
            <p>{two ? 'Enabled locally' : 'Not enabled · Recommended'}</p>
            <Row>
              <Go primary to="/settings/two">
                {two ? 'Manage 2FA' : 'Enable 2FA'}
              </Go>
              <Go to="/settings/sessions">View active sessions</Go>
            </Row>
          </Panel>
          <form
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                data = new FormData(form);
              const next = String(data.get('new'));
              if (data.get('current') !== demo)
                say('Incorrect current password. Use the demo example.');
              else if (!strong(next) || next !== data.get('repeat'))
                say(
                  'Use a different fictional password of at least 12 characters with a number. Check confirmation.',
                );
              else {
                update({ passwordDemo: true });
                say('Password update simulated. Your demo login is unchanged.');
              }
              form.reset();
              set(false);
            }}
          >
            <Panel title="Change password">
              <PasswordField label="Current password" name="current" autoComplete="off" />
              <div className="scan-pair">
                <PasswordField
                  label="New password"
                  name="new"
                  autoComplete="new-password"
                  onChange={(e) => set(strong(e.target.value))}
                />
                <PasswordField
                  label="Confirm new password"
                  name="repeat"
                  autoComplete="new-password"
                />
              </div>
              <PasswordStrength
                level={ready ? 'strong' : 'neutral'}
                label={
                  ready
                    ? 'Demo requirements met'
                    : 'Use 12+ characters and a number. Avoid common passwords.'
                }
              />
              <Row>
                <Button type="submit">Update password</Button>
                <Go to="/settings">Cancel</Go>
              </Row>
            </Panel>
          </form>
          <Panel title="Recent security activity">
            Successful sign-in · Windows / Chrome · Example
          </Panel>
        </>
      ) : view === 'two' ? (
        <>
          <Panel title="Set up authenticator">
            <strong>1. Authenticator preview</strong>
            <p>QR and setup keys require a backend. No authenticator is linked.</p>
            <strong>2. Test verification</strong>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = new FormData(e.currentTarget).get('code');
                key(otp + 1);
                if (code !== '123456')
                  return say('Invalid verification code. Try the six demo digits again.');
                if (two) return ask('Disable 2FA');
                update({ two: true });
                say('2FA enabled in simulation only.');
              }}
            >
              <OTPField
                key={otp}
                name="code"
                label="Six-digit verification code"
                autoComplete="off"
                description="Use the fictional example 123456 only."
              />
              <Row>
                <Button type="submit">{two ? 'Disable 2FA' : 'Verify & enable 2FA'}</Button>
                <Go to="/settings/security">Cancel</Go>
              </Row>
            </form>
          </Panel>
          {two && (
            <Note title="Recovery codes · Illustration only">
              DEMO-XXXX · DEMO-YYYY. Recovery generation, copying and downloads are unavailable in
              this simulation.
            </Note>
          )}
        </>
      ) : account ? (
        <>
          <Panel title="Deactivate account">
            <p>End this local demo. Signing in again starts a new session.</p>
            <Row>
              <Button appearance="destructiveOutline" onClick={() => ask('Deactivate')}>
                Deactivate account
              </Button>
            </Row>
          </Panel>
          <Panel title="Delete account permanently">
            <Note title="Local data only" tone="error">
              Real account deletion requires backend integration. This clears the current simulated
              session, including history, learning, reports and profile edits.
            </Note>
            <Go link to="/settings/privacy">
              Download data first
            </Go>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                e.currentTarget.reset();
                if (data.get('identity') !== demo || !data.has('agree'))
                  return say('Confirm the demo password and acknowledge the consequences.');
                ask('Delete demo data');
              }}
            >
              <PasswordField name="identity" label="Confirm identity" autoComplete="off" />
              <Checkbox
                name="agree"
                label="I understand the consequences of deleting my account."
              />
              <Row>
                <Button type="submit" appearance="destructive">
                  Delete account permanently
                </Button>
                <Go to="/settings">Cancel</Go>
              </Row>
            </form>
          </Panel>
        </>
      ) : (
        <>
          <Panel title="Active devices">
            <Row spread>
              Windows · Chrome<strong>Current device</strong>
            </Row>
            {devices.map((d, i) => (
              <Row spread key={d}>
                {d} · Last active {i ? '3 days' : '2 hours'} ago
                <Button appearance="outline" onClick={() => ask(d)}>
                  Revoke session
                </Button>
              </Row>
            ))}
            <Row>
              <Button disabled={!devices.length} onClick={() => ask('all')}>
                Sign out other devices
              </Button>
            </Row>
          </Panel>
          <Panel title="Recent login activity">
            Successful login · Chrome · Approx. India<p>Failed login · Unknown browser</p>
            <p>Successful login · Safari</p>
          </Panel>
        </>
      )}
      {status && <p role="status">{status}</p>}
      {confirm && (
        <Dialog
          copy={{
            title: confirm + '?',
            description: account
              ? 'Clear only the data of this local demo session? This cannot be undone.'
              : 'Confirm this simulated security action. No server changes.',
            confirm: 'Confirm simulation',
            cancel: 'Cancel',
            destructive: true,
          }}
          onCancel={() => ask('')}
          onConfirm={action}
        />
      )}
    </>
  );
}
function strong(value: string) {
  return value.length >= 12 && /\d/.test(value) && !/password|123456|qwerty/i.test(value);
}
