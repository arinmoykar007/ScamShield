import { ui } from '../../locales/ui';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField } from '../../components/ui/forms';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { Avatar } from '../../components/ui/navigation/Account';
import {
  Heading,
  Panel,
  Button,
  Go,
  Row,
  Note,
  Meter,
  Pick,
  Attachment,
  Unavailable,
} from '../member/Shared';
import { useMember, usePreview } from '../member/useMember';
import { Security } from './Security';
import { Preferences } from './Preferences';
import { Help } from './Help';

const sections = [
  ['edit', 'Personal information', 'Manage your profile', 'Personal Information & Edit Profile'],
  [
    'security',
    'Account security',
    'Password, 2FA and sessions',
    'Account Security & Password Management',
  ],
  ['privacy', 'Privacy & data', 'Control your information', 'Privacy & Data Management'],
  ['notifications', 'Notifications', 'Manage alerts', 'Notification Preferences'],
  ['language', 'Language & region', 'Personalize language', 'Language & Regional Preferences'],
  ['appearance', 'Appearance', 'Display and accessibility', 'Appearance & Accessibility Settings'],
  ['scans', 'Scan preferences', 'Customize analysis', 'Scan & Analysis Preferences'],
  ['help', 'Help & support', 'Get assistance', 'Help Centre & Support'],
];
const extra: Record<string, [string, string]> = {
  two: ['08.4', 'Two-Factor Authentication Setup'],
  sessions: ['08.5', 'Active Sessions & Login Activity'],
  support: ['08.12', 'Contact Support & Report an Issue'],
  account: ['08.13', 'Account Deactivation & Deletion'],
};
export function Settings({ root, view, id }: { root: string; view: string; id: string }) {
  const { profile, setup, update, pendingEmail, two } = useMember();
  const image = usePreview(profile.photo);
  if (id || (root === 'profile' && view)) return <Unavailable to="/settings" />;
  if (!view) {
    if (setup)
      return (
        <>
          <Heading code="08.1A" title="New User / Profile Setup" />
          <Panel title="Welcome to ScamShield">
            Complete your profile at your own pace. Optional details are not required for scanning.
            <Meter label="Profile setup" value={25} />
            <p>Email verified · Simulation</p>
            <Row spread>
              <strong>Add profile picture</strong>Optional
            </Row>
            <Row spread>
              <strong>{ui('Personal information')}</strong>Review your display name
            </Row>
            <Row spread>
              <Go to="/settings/language">Language preference</Go>Choose your preferred language
            </Row>
            <Row spread>
              <Go to="/settings/privacy">Privacy preferences</Go>Review data retention
            </Row>
            <Row spread>
              <strong>Two-factor authentication</strong>
              {two ? 'Enabled in simulation' : 'Recommended, optional'}
            </Row>
            <Row>
              <Go primary to="/settings/edit">
                Complete profile
              </Go>
              <Go to="/settings/security">Set up security</Go>
              <Button onClick={() => update({ setup: false })}>Skip for now</Button>
              <Go to="/dashboard">Go to dashboard</Go>
            </Row>
          </Panel>
        </>
      );
    return (
      <>
        <Heading code="08.1" title="Profile & Settings Overview" />
        <Panel title="Your profile">
          <Row>
            <Avatar name={profile.name} image={image} size={48} />
            <div>
              <strong>{profile.name}</strong>
              <p>Personal demo account · {profile.email}</p>
            </div>
          </Row>
          <Note
            tone={pendingEmail ? 'warning' : 'good'}
            title={pendingEmail ? 'Email verification pending' : 'Email verified'}
          >
            {pendingEmail
              ? 'Finish the simulation in Edit profile.'
              : 'Illustrative status only. No verification email was sent.'}
          </Note>
          <Meter
            label="Profile completion"
            value={
              [profile.first, profile.last, profile.email, profile.name, profile.photo].filter(
                Boolean,
              ).length * 20
            }
          />
          <Row>
            <Go primary to="/settings/edit">
              Edit profile
            </Go>
            <Go to="/settings/security">Review security</Go>
          </Row>
        </Panel>
        <div className="scan-pair">
          {sections.map(([key, title, description]) => (
            <Panel key={key} title={title}>
              <p>{description}</p>
              <Go primary to={'/settings/' + key}>
                Manage settings
              </Go>
            </Panel>
          ))}
        </div>
      </>
    );
  }
  const index = sections.findIndex((s) => s[0] === view);
  if (index < 0 && !Object.hasOwn(extra, view)) return <Unavailable to="/settings" />;
  const [code, title] =
    index >= 0 ? ['08.' + [2, 3, 6, 7, 8, 9, 10, 11][index], sections[index][3]] : extra[view];
  return (
    <>
      <Heading code={code} title={title} />
      {view === 'edit' ? (
        <Edit />
      ) : (
        <>
          <Row spread={view === 'security'}>
            <Go link to="/settings">
              Back to Profile &amp; Settings
            </Go>
          </Row>
          {['security', 'sessions', 'two', 'account'].includes(view) ? (
            <Security view={view} />
          ) : view === 'help' || view === 'support' ? (
            <Help support={view === 'support'} />
          ) : (
            <Preferences view={view} />
          )}
        </>
      )}
    </>
  );
}
function Edit() {
  const { profile, profileDraft, update, preferences, pendingEmail } = useMember(),
    nav = useNavigate();
  const dirty = !!profileDraft;
  const p = profileDraft ?? {
    ...profile,
    email: pendingEmail || profile.email,
    country: preferences.country,
  };
  const [message, say] = useState(''),
    [cancel, ask] = useState(false);
  const image = usePreview(p.photo);
  function change(fields: Partial<typeof p>) {
    say('');
    update({ profileDraft: { ...p, ...fields } });
  }
  useEffect(() => {
    if (!dirty) return;
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', leave);
    return () => window.removeEventListener('beforeunload', leave);
  }, [dirty]);
  function back() {
    if (dirty) ask(true);
    else nav('/settings');
  }
  function save() {
    if (
      !p.first.trim() ||
      !p.last.trim() ||
      !p.name.trim() ||
      !/^[-\w.]+@example\.invalid$/i.test(p.email) ||
      (p.phone && !/^0{8,12}$/.test(p.phone))
    )
      return say(
        'Enter names, a fictional @example.invalid email and only zeros for an optional demo phone (8–12 digits).',
      );
    update({
      profile: {
        first: p.first.trim(),
        last: p.last.trim(),
        name: p.name.trim(),
        phone: p.phone,
        email: profile.email,
        photo: p.photo,
      },
      profileDraft: undefined,
      setup: false,
      preferences: { ...preferences, country: p.country },
      pendingEmail: p.email === profile.email ? '' : p.email,
    });
    say('Profile updated in this session.');
  }
  return (
    <>
      <Row>
        <Button appearance="link" onClick={back}>
          Back to Profile &amp; Settings
        </Button>
      </Row>
      <Panel title="Profile picture">
        <Row>
          <Avatar size={48} name={p.name || 'Demo'} image={image} />
          {p.photo ? 'Local picture' : 'Default avatar'}
        </Row>
        <Attachment label="Upload photo" file={p.photo} set={(photo) => change({ photo })} />
      </Panel>
      <Panel title="Personal information">
        <p>Fictional values only. Use @example.invalid and zeros for demo phone numbers.</p>
        <div className="scan-pair">
          {(['first', 'last', 'email', 'phone'] as const).map((k, i) => (
            <TextField
              key={k}
              autoComplete="off"
              label={['First name', 'Last name', 'Email address', 'Phone number (optional)'][i]}
              value={p[k]}
              maxLength={60}
              onChange={(e) => change({ [k]: e.target.value })}
            />
          ))}
          <Pick
            label="Country"
            options={['India', 'Bangladesh', 'Other']}
            value={p.country}
            set={(country) => change({ country })}
          />
          <TextField
            label="Display name"
            value={p.name}
            maxLength={24}
            onChange={(e) => change({ name: e.target.value })}
          />
        </div>
        <Note title="Email changes require verification">
          Your existing address remains active until you confirm the fictional address locally.
          Login credentials remain unchanged.
        </Note>
        {pendingEmail && (
          <Row>
            <strong>Pending · {pendingEmail}</strong>
            <Button
              disabled={dirty}
              onClick={() => {
                update({ profile: { ...profile, email: pendingEmail }, pendingEmail: '' });
                say('Email verified locally.');
              }}
            >
              Simulate verification
            </Button>
            <Button
              appearance="outline"
              onClick={() => say('Simulated resend only. No email sent.')}
            >
              Resend email
            </Button>
          </Row>
        )}
        {message && <p role="status">{message}</p>}
        <Row>
          <Button onClick={save}>Save changes</Button>
          <Button appearance="secondary" onClick={back}>
            Cancel
          </Button>
        </Row>
      </Panel>
      {cancel && (
        <Dialog
          copy={{
            title: 'Unsaved changes',
            description: 'Discard the local edits and leave this page?',
            cancel: 'Keep editing',
            confirm: 'Discard changes',
          }}
          onCancel={() => ask(false)}
          onConfirm={() => {
            update({ profileDraft: undefined });
            nav('/settings');
          }}
        />
      )}
    </>
  );
}
