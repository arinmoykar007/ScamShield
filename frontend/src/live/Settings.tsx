import { useState } from 'react';
import { z } from 'zod';
import { useLocation } from 'react-router-dom';
import { useSession } from '../context/session';
import { useScans } from '../features/scans/repository';
import { Heading, Go, Row, Panel, Button, Note } from '../pages/member/Shared';
import { channels } from '../pages/member/model';
import { change, download, identity, str, bool, num, id, page, prefs } from '../services/live';
import { Task, Field, Resource, Pager } from './Controls';
const devices = z.array(z.object({ id, current: bool, device: str, lastActive: num }));
const tickets = page(z.object({ id, subject: str, status: str, category: str }));
const thread = z.object({ messages: z.array(z.object({ text: str, staff: bool })), status: str });
function Support() {
  const [p, go] = useState(1),
    [selected, select] = useState('');
  return (
    <Resource path="support" schema={tickets} query={{ page: p }}>
      {(d, reload) => (
        <>
          <Panel title="Help & support">
            <Task
              title="Open ticket"
              submit={async (v) => {
                await change('support', { ...v, emailConsent: !!v.emailConsent });
                select('');
                go(1);
                reload();
              }}
            >
              <Field name="subject" label="Subject" maxLength={120} />
              <Field
                name="category"
                label="Category"
                options={['Account', 'Scanner', 'Privacy', 'Other']}
              />
              <Field multiline name="description" label="Description · omit sensitive details" />
              <Field
                name="emailConsent"
                type="checkbox"
                label="Allow email updates if configured and enabled in preferences"
              />
            </Task>
          </Panel>
          <Panel title="Support tickets">
            {d.items.map((t) => (
              <Row key={t.id}>
                <Button appearance="link" onClick={() => select(t.id)}>
                  {t.subject}
                </Button>
                {t.status}
              </Row>
            ))}
            <Pager data={d} go={go} />
          </Panel>
          {selected && (
            <Resource path={'support/' + selected} schema={thread}>
              {(t, update) => (
                <Panel title="Conversation">
                  {t.messages.map((m, i) => (
                    <p key={i}>
                      {m.staff ? 'Support' : 'You'} · {m.text}
                    </p>
                  ))}
                  {t.status === 'open' && (
                    <Task
                      title="Reply"
                      submit={async (v) => {
                        await change('support/' + selected + '/reply', v);
                        update();
                      }}
                    >
                      <Field multiline label="Reply" name="text" />
                    </Task>
                  )}
                </Panel>
              )}
            </Resource>
          )}
        </>
      )}
    </Resource>
  );
}
function Proof() {
  const { server } = useSession();
  return (
    <>
      <Field name="password" label="Current password" autoComplete="current-password" />
      {server?.mfa && (
        <Field
          name="code"
          label="Fresh authenticator code"
          type="password"
          autoComplete="one-time-code"
        />
      )}
    </>
  );
}
function Security() {
  const { server, session } = useSession();
  const [secret, setup] = useState(''),
    [codes, issued] = useState<string[]>([]);
  const admin = session.stage === 'active' && session.role === 'admin';
  async function end(path: string, v: unknown, remove = false) {
    await change(path, v, remove ? 'DELETE' : 'POST');
    location.replace('/signed-out');
  }
  if (codes.length)
    return (
      <Panel title="Save recovery codes now">
        <p>Store each single-use code privately. All sessions have been revoked.</p>
        {codes.map((c) => (
          <code className="connected-copy" key={c}>
            {c}
          </code>
        ))}
        <Button onClick={() => location.replace('/login')}>Log in</Button>
      </Panel>
    );
  return (
    <>
      <Panel title="Account security">
        <Task title="Change password" submit={(v) => end('auth/password', v)}>
          <Field name="currentPassword" label="Current password" autoComplete="current-password" />
          <Field
            name="newPassword"
            minLength={15}
            maxLength={128}
            label="New password (15–128 characters)"
            autoComplete="new-password"
          />
          {server?.mfa && <Field name="code" type="password" label="Fresh authenticator code" />}
        </Task>
      </Panel>
      <Panel title="Two-factor authentication">
        {server?.mfa ? (
          admin ? (
            <p>Required for administrator access.</p>
          ) : (
            <Task
              title="Disable two-factor authentication"
              submit={(v) => end('auth/totp/disable', v)}
            >
              <Proof />
            </Task>
          )
        ) : secret ? (
          <Task
            title="Enable two-factor authentication"
            submit={async (v) => {
              const result = z
                .object({ recoveryCodes: str.array() })
                .parse(await change('auth/totp/enable', v));
              issued(result.recoveryCodes);
              setup('');
            }}
          >
            <p>Enter this private key in your authenticator. Do not share it.</p>
            <code className="connected-copy">{secret}</code>
            <Field name="code" type="password" label="Authenticator code" />
          </Task>
        ) : (
          <Task
            title="Set up authenticator"
            submit={async (v) => {
              const result = z.object({ uri: str }).parse(await change('auth/totp/setup', v));
              setup(new URL(result.uri).searchParams.get('secret') ?? '');
              return false;
            }}
          >
            <Proof />
          </Task>
        )}
      </Panel>
      <Resource path="auth/sessions" schema={devices}>
        {(rows, reload) => (
          <Panel title="Active sessions">
            {rows.map((r) => (
              <Row key={r.id}>
                {r.device} · {new Date(r.lastActive).toLocaleString()}
                {r.current ? (
                  <Button onClick={server?.logout}>Log out</Button>
                ) : (
                  <Task
                    title="Revoke"
                    submit={async () => {
                      await identity.revoke({ sessionId: r.id });
                      reload();
                    }}
                  />
                )}
              </Row>
            ))}
          </Panel>
        )}
      </Resource>
      <Panel title="Export account data">
        <p>The download contains private records. Store it securely.</p>
        <Task
          title="Download JSON"
          submit={async (v) => {
            download('account.json', await change('account/export', v));
            return 'Download requested';
          }}
        >
          <Proof />
        </Task>
      </Panel>
      {!admin && (
        <Panel title="Delete account">
          <Task
            title="Delete account"
            submit={async (v) => {
              if (!confirm('Delete this account and its member records permanently?')) return false;
              await end('account', v, true);
            }}
          >
            <Proof />
            <Field
              name="confirm"
              label="Type DELETE to permanently remove your member data. Security audits are retained."
              pattern="DELETE"
            />
          </Task>
        </Panel>
      )}
    </>
  );
}
const choices = {
  siteLanguage: ['en', 'hi', 'bn'],
  retention: ['Session only', '30 days', '90 days'],
  size: ['Default', 'Large'],
  scanner: ['Show selection', 'Message', 'Email', 'Screenshot', 'URL'],
  language: ['Use language preference', 'English', 'Hindi', 'Bengali'],
  country: ['India', 'Bangladesh', 'Other'],
  zone: ['Asia/Kolkata', 'Asia/Dhaka', 'UTC'],
  format: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'],
};
const labels = {
  siteLanguage: 'Website language',
  retention: 'Summary retention',
  size: 'Text size',
  scanner: 'Default scanner',
  language: 'Analysis language',
  country: 'Country',
  zone: 'Time zone',
  format: 'Date format',
};
const checks = {
  focus: 'Enhanced focus',
  motion: 'Reduce motion',
  contrast: 'High contrast',
  compact: 'Compact sidebar',
  supportEmail: 'Allow support email when configured',
};
function Preferences() {
  const { server } = useSession(),
    { patch } = useScans();
  return (
    <Resource path="account/preferences" schema={prefs}>
      {(p, reload) => (
        <Panel title="Preferences">
          <Note title="Privacy">
            Only summaries are retained. Shortening retention deletes older summaries. Session only
            removes all saved scans. Email preferences require configured delivery.
          </Note>
          <Task
            title="Save preferences"
            submit={async (v) => {
              if (
                p.history &&
                parseInt(v.retention || '0') !== parseInt(p.retention) &&
                (v.retention === 'Session only' || parseInt(v.retention) < parseInt(p.retention)) &&
                !confirm('Shortening retention permanently removes affected summaries. Continue?')
              )
                return false;
              const history = v.retention !== 'Session only';
              await change(
                'account/preferences',
                {
                  ...Object.fromEntries(Object.keys(choices).map((k) => [k, v[k]])),
                  ...Object.fromEntries(Object.keys(checks).map((k) => [k, !!v[k]])),
                  history,
                  web: p.web.map((b, i) => (i === 1 || i === 2 ? !!v['web' + i] : b)),
                },
                'PATCH',
              );
              if (!history) patch({ liveResult: undefined });
              await server?.refresh();
              reload();
            }}
          >
            <div className="scan-pair">
              {(Object.keys(choices) as (keyof typeof choices)[]).map((k) => (
                <Field
                  key={k}
                  name={k}
                  label={labels[k]}
                  options={choices[k]}
                  defaultValue={k === 'retention' && !p.history ? 'Session only' : p[k]}
                />
              ))}
            </div>
            {(Object.keys(checks) as (keyof typeof checks)[]).map((k) => (
              <Field key={k} type="checkbox" name={k} label={checks[k]} defaultChecked={p[k]} />
            ))}
            {[1, 2].map((i) => (
              <Field
                key={i}
                name={'web' + i}
                label={channels[i]}
                type="checkbox"
                defaultChecked={p.web[i]}
              />
            ))}
            <p>
              Security and support notices stay on. Scheduled digests and general email delivery are
              unavailable.
            </p>
          </Task>
        </Panel>
      )}
    </Resource>
  );
}
export default function Settings() {
  const { pathname } = useLocation(),
    { server } = useSession(),
    {
      member: { profile },
    } = useScans();
  const admin = pathname.startsWith('/admin');
  return (
    <>
      <Heading title={admin ? 'Profile' : 'Profile & Settings'} code="08" />
      {!admin && (
        <Row>
          <Go to="/profile">Profile</Go>
          <Go to="/settings">Preferences</Go>
          <Go to="/settings/security">Account security</Go>
          <Go to="/settings/support">Help & support</Go>
        </Row>
      )}
      {pathname === '/settings' ? (
        <Preferences />
      ) : pathname === '/settings/security' ? (
        <Security />
      ) : ['/settings/help', '/settings/support'].includes(pathname) ? (
        <Support />
      ) : (
        <>
          <Panel title="Profile">
            <p>{profile.email} · Verified · Email changes unavailable</p>
            <Task
              title="Save profile"
              submit={async (v) => {
                await change('account/profile', v, 'PATCH');
                await server?.refresh();
              }}
            >
              <Field name="name" label="Display name" defaultValue={profile.name} maxLength={100} />
              <div className="scan-pair">
                <Field
                  name="first"
                  label="First name"
                  defaultValue={profile.first}
                  required={false}
                />
                <Field name="last" label="Last name" defaultValue={profile.last} required={false} />
              </div>
              <Field
                name="phone"
                label="Phone"
                type="tel"
                defaultValue={profile.phone}
                required={false}
              />
            </Task>
          </Panel>
          {admin && <Security />}
        </>
      )}
    </>
  );
}
