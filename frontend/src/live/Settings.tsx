import { sections } from '../pages/settings/settingsSections';
import { HelpTopics } from '../pages/settings/HelpTopics';
import { useTranslation } from 'react-i18next';
import { languages, languageNames } from '../locales/languages';
import { useState } from 'react';
import { z } from 'zod';
import { useLocation } from 'react-router-dom';
import { ui } from '../locales/ui';
import { useSession } from '../context/session';
import { useScans } from '../features/scans/repository';
import { Avatar } from '../components/ui/navigation/Account';
import { SectionCards } from '../pages/settings/Sections';
import { Meter, Heading, Go, Row, Panel, Button, Note } from '../pages/member/Shared';
import { channels } from '../pages/member/model';
import { change, download, identity, str, bool, num, id, page, prefs } from '../services/live';
import { Task, Field, Resource, Pager } from './Controls';
import { GoogleLink } from './GoogleLink';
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
function Security({ section = 'security' }: { section?: string }) {
  const all = section === 'security';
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
      {all && (
        <Panel title="Account security">
          <Task title="Change password" submit={(v) => end('auth/password', v)}>
            <Field
              name="currentPassword"
              label="Current password"
              autoComplete="current-password"
            />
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
      )}
      {all && (
        <GoogleLink>
          <Proof />
        </GoogleLink>
      )}
      {(all || section === 'two') && (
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
          ) : 'verified' in session && session.verified === false ? (
            <>
              <p>{ui('Verify your email before setting up two-factor authentication.')}</p>
              <Resource path="auth/delivery" schema={z.object({ mode: str })}>
                {(d) =>
                  d.mode === 'configured' ? (
                    <Go to="/welcome">Verify email</Go>
                  ) : (
                    <p>{ui('Email verification is currently unavailable.')}</p>
                  )
                }
              </Resource>
            </>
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
      )}
      {(all || section === 'sessions') && (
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
      )}
      {(all || section === 'account') && (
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
      )}
      {!admin && (all || section === 'account') && (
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
  siteLanguage: languages,
  retention: ['Session only', '30 days', '90 days'],
  size: ['Default', 'Large'],
  scanner: ['Show selection', 'Message', 'Email', 'Screenshot', 'URL'],
  language: ['Use language preference', ...Object.values(languageNames)],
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
const groups: Record<string, string[]> = {
  language: ['siteLanguage', 'language', 'country', 'zone', 'format'],
  appearance: ['size', 'focus', 'motion', 'contrast', 'compact'],
  notifications: ['supportEmail', 'web'],
  privacy: ['retention'],
  scans: ['scanner', 'language'],
};
function Preferences({ section }: { section: string }) {
  const included = (key: string) => !section || groups[section]?.includes(key);
  const fields = (Object.keys(choices) as (keyof typeof choices)[]).filter(included);
  const toggles = (Object.keys(checks) as (keyof typeof checks)[]).filter(included);
  const { server } = useSession(),
    { patch } = useScans();
  const { i18n } = useTranslation();
  return (
    <Resource path="account/preferences" schema={prefs}>
      {(p, reload) => (
        <Panel title={section ? sections.find((s) => s[0] === section)?.[1] : 'Preferences'}>
          {included('retention') && (
            <Note title="Privacy">
              Only summaries are retained. Shortening retention deletes older summaries. Session
              only removes all saved scans. Email preferences require configured delivery.
            </Note>
          )}
          <Task
            title="Save preferences"
            submit={async (v) => {
              if (
                p.history &&
                parseInt(v.retention || '0') !== parseInt(p.retention) &&
                (v.retention === 'Session only' || parseInt(v.retention) < parseInt(p.retention)) &&
                !confirm(
                  ui('Shortening retention permanently removes affected summaries. Continue?'),
                )
              )
                return false;
              const history = v.retention !== 'Session only';
              await change(
                'account/preferences',
                {
                  ...Object.fromEntries(fields.map((k) => [k, v[k]])),
                  ...Object.fromEntries(toggles.map((k) => [k, !!v[k]])),
                  ...(included('retention') ? { history } : {}),
                  ...(included('web')
                    ? { web: p.web.map((b, i) => (i === 1 || i === 2 ? !!v['web' + i] : b)) }
                    : {}),
                },
                'PATCH',
              );
              if (!history) patch({ liveResult: undefined });
              await server?.refresh();
              reload();
            }}
          >
            <div className="scan-pair">
              {fields.map((k) => (
                <Field
                  key={k === 'siteLanguage' ? i18n.language : k}
                  name={k}
                  label={labels[k]}
                  options={choices[k]}
                  defaultValue={
                    k === 'siteLanguage'
                      ? i18n.language
                      : k === 'retention' && !p.history
                        ? 'Session only'
                        : p[k]
                  }
                />
              ))}
            </div>
            {toggles.map((k) => (
              <Field key={k} type="checkbox" name={k} label={checks[k]} defaultChecked={p[k]} />
            ))}
            {included('web') &&
              [1, 2].map((i) => (
                <Field
                  key={i}
                  name={'web' + i}
                  label={channels[i]}
                  type="checkbox"
                  defaultChecked={p.web[i]}
                />
              ))}
            {included('web') && (
              <p>
                {ui(
                  'Security and support notices stay on. Scheduled digests and general email delivery are unavailable.',
                )}
              </p>
            )}
          </Task>
        </Panel>
      )}
    </Resource>
  );
}
export default function Settings() {
  const { pathname } = useLocation(),
    { server, session } = useSession(),
    {
      member: { profile },
    } = useScans();
  const admin = pathname.startsWith('/admin');
  const section = pathname.split('/')[2] ?? '';
  const extra = new Map([
    ['two', ['08.4', 'Two-Factor Authentication Setup']],
    ['sessions', ['08.5', 'Active Sessions & Login Activity']],
    ['account', ['08.13', 'Account Deactivation & Deletion']],
    ['support', ['08.12', 'Contact Support & Report an Issue']],
  ]).get(section);
  const current = sections.find((s) => s[0] === section);
  const verified = 'verified' in session && session.verified === true;
  return (
    <>
      <Heading
        title={
          current?.[3] ??
          extra?.[1] ??
          (admin || pathname === '/profile' ? 'Profile' : 'Profile & Settings')
        }
        code={
          current
            ? '08.' + [2, 3, 6, 7, 8, 9, 10, 11][sections.indexOf(current)]
            : (extra?.[0] ?? '08.1')
        }
      />
      {!admin && (
        <Row>
          <Go to="/profile">Profile</Go>
          <Go to="/settings">Preferences</Go>
          <Go to="/settings/security">Account security</Go>
          <Go to="/settings/support">Help & support</Go>
        </Row>
      )}
      {pathname === '/settings' && (
        <>
          <Panel title="Profile">
            <Row>
              <Avatar name={profile.name} size={48} />
              <div>
                <strong>{profile.name}</strong>
                <p>{profile.email}</p>
              </div>
            </Row>
            <Note
              tone={verified ? 'good' : 'warning'}
              title={verified ? 'Email verified' : 'Email unverified'}
            >
              <Go link to="/settings/security">
                Review security
              </Go>
            </Note>
            <Meter
              label="Profile completion"
              value={
                [profile.first, profile.last, profile.email, profile.name, profile.phone].filter(
                  Boolean,
                ).length * 20
              }
            />
            <Row>
              <Go primary to="/settings/edit">
                Edit profile
              </Go>
            </Row>
          </Panel>
          <SectionCards />
        </>
      )}
      {pathname === '/settings' || Object.hasOwn(groups, section) ? (
        <Preferences key={section} section={section} />
      ) : ['security', 'two', 'sessions', 'account'].includes(section) ? (
        <>
          <Row>
            <Go to="/settings/two">Two-factor authentication</Go>
            <Go to="/settings/sessions">Active sessions</Go>
            <Go to="/settings/account">Account data</Go>
          </Row>
          <Security section={section} />
        </>
      ) : pathname === '/settings/help' ? (
        <HelpTopics live />
      ) : pathname === '/settings/support' ? (
        <Support />
      ) : (
        <>
          <Panel title="Profile">
            <p>
              {profile.email} ·{' '}
              {'verified' in session && session.verified === false
                ? ui('Email unverified')
                : 'Verified'}{' '}
              · Email changes unavailable
            </p>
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
