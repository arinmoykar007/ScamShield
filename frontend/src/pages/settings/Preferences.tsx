import { ui } from '../../locales/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch, Checkbox, LanguageSelect, TextField } from '../../components/ui/forms';
import { DataTable } from '../../components/ui/tables/DataTable';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { useScans } from '../../features/scans/repository';
import { kinds } from '../../features/scans/analysis';
import { Panel, Note, Pick, Button, Row, Go, Official } from '../member/Shared';
import { useMember } from '../member/useMember';
import { defaults, channels, dateLabel } from '../member/model';
const groups: Record<string, (keyof typeof defaults)[]> = {
  privacy: ['history', 'retain', 'mask', 'recommend', 'analytics', 'retention'],
  notifications: ['web', 'email', 'digest', 'quiet', 'zone'],
  language: ['country', 'zone', 'format', 'explanation'],
  appearance: ['size', 'contrast', 'motion', 'focus', 'compact'],
  scans: ['scanner', 'detail', 'language', 'formatExport', 'actions', 'regional'],
};
const languages = ['English', 'Hindi', 'Bengali'];
export function Preferences({ view }: { view: string }) {
  const { preferences, update, activity, reports } = useMember(),
    { rows, remove, patch, member } = useScans();
  const { i18n } = useTranslation();
  const [p, set] = useState(preferences),
    [locale, choose] = useState<string>(),
    [message, say] = useState(''),
    [clear, ask] = useState(false),
    [exporting, review] = useState(false);
  const [now] = useState(() => new Date());
  function field(key: keyof typeof defaults, label: string, options: readonly string[]) {
    return (
      <Pick
        label={label}
        value={String(p[key])}
        options={options}
        set={(v) => set({ ...p, [key]: v })}
      />
    );
  }
  function toggle(
    key: keyof typeof defaults,
    label: string,
    description: string,
    disabled = false,
  ) {
    return (
      <div>
        <Switch
          label={label}
          checked={Boolean(p[key])}
          disabled={disabled}
          onChange={() => set({ ...p, [key]: !p[key] })}
        />
        <p>{description}</p>
      </div>
    );
  }
  function save() {
    if (
      view === 'notifications' &&
      !/^([01]\d|2[0-3]):[0-5]\d\s*[-–]\s*([01]\d|2[0-3]):[0-5]\d$/.test(p.quiet)
    )
      return say('Use quiet hours such as 22:00 – 07:00.');
    if (view === 'language' && locale) {
      void i18n.changeLanguage(locale);
      choose(undefined);
    }
    if (view === 'language' || view === 'scans') {
      const language = p.language === 'Use language preference' ? p.explanation : p.language;
      patch({
        member: { ...member, preferences: p },
        language: ['en', 'hi', 'bn'][languages.indexOf(language)] ?? '',
      });
    } else update({ preferences: p });
    say('Preferences saved for this session.');
  }
  const zone = field('zone', 'Time zone', ['Asia/Kolkata', 'Asia/Dhaka', 'UTC']);
  function download() {
    const data = {
      demo: true,
      scans: rows.map(({ id, score, status }) => ({ id, score, status })),
      reports: reports.map(({ id, status }) => ({ id, status })),
      learning: activity,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'scamshield-demo-summary.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say(
      'Local summary export requested. Profile fields, credentials, original content and attachments are excluded.',
    );
  }
  return (
    <>
      {view === 'privacy' ? (
        <Panel title="Privacy preferences">
          {toggle(
            'history',
            'Save scan history',
            'Automatically save completed and partial results, including reviewed text, in this session. Manual saves remain available.',
          )}
          {toggle(
            'retain',
            'Retain original submitted content',
            'Persistent storage unavailable. Saved scans include reviewed text only in memory. Images are not retained.',
            true,
          )}
          {toggle(
            'mask',
            'Sensitive data masking',
            'Fixed public preview omits private fields. Review private content manually.',
            true,
          )}
          {toggle(
            'recommend',
            'Personalized recommendations',
            'Use learning progress to tailor the safety tip.',
          )}
          {toggle(
            'analytics',
            'Anonymous usage analytics',
            'Unavailable. No analytics are sent.',
            true,
          )}
          {field('retention', 'Data retention preference', ['Session only', '30 days', '90 days'])}
          <p>Day ranges are illustrative only. Data clears on reload or sign-out.</p>
        </Panel>
      ) : view === 'appearance' ? (
        <>
          <Panel title="Appearance theme">
            <div className="member-three">
              {['Light', 'Dark', 'System'].map((name, i) => (
                <div className="sd-surface member-stack" key={name}>
                  <strong>{name}</strong>
                  <div className={'member-theme ' + (i === 1 ? 'dark' : '')}>
                    <b>Menu</b>
                    <span>Header</span>
                    <span>Content card</span>
                    <span>Content card</span>
                  </div>
                  <Button
                    disabled={i !== 0}
                    aria-pressed={i === 0}
                    appearance={i ? 'outline' : 'primary'}
                  >
                    {i ? 'Preview only' : 'Selected'}
                  </Button>
                </div>
              ))}
            </div>
            <p>
              Light is the supported workspace theme. Dark and System previews are illustrative.
            </p>
          </Panel>
          <Panel title="Accessibility">
            {field('size', 'Text size', ['Default', 'Large'])}
            {toggle(
              'contrast',
              'High contrast',
              'Darken workspace paragraph text. Limited preview, not a complete contrast mode.',
            )}
            {toggle('motion', 'Reduce animations', 'Limit workspace animation and transitions.')}
            {toggle('focus', 'Enhanced keyboard focus', 'Strengthen visible focus outlines.')}
            {toggle('compact', 'Compact sidebar', 'Use collapsed navigation by default.')}
          </Panel>
        </>
      ) : view === 'language' ? (
        <>
          <Panel title="Language preferences">
            <LanguageSelect
              label="Website language"
              value={locale ?? i18n.language}
              onValueChange={choose}
            />
            {field('explanation', 'Scam explanation language', ['Website language', ...languages])}
            <p>
              English, Hindi and Bengali · Translation coverage is partial. Scanner-specific choices
              take precedence.
            </p>
          </Panel>
          <Panel title="Regional preferences">
            {field('country', 'Country / region', ['India', 'Bangladesh', 'Other'])}
            {zone}
            {field('format', 'Date format', ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'])}
            <p>
              Local preview · {dateLabel(now, p.format, p.zone)} · Applied to new support requests.
            </p>
            {p.country === 'India' && <Official />}
          </Panel>
        </>
      ) : view === 'notifications' ? (
        <>
          <Panel title="Notification channels">
            <DataTable
              label="Delivery channels"
              rows={channels.map((id, i) => ({ id, i }))}
              columns={[
                { key: 'type', header: 'Notification type', cell: (r) => r.id },
                ...(['web', 'email'] as const).map((k) => ({
                  key: k,
                  header: k === 'web' ? 'Web' : 'Email',
                  cell: ({ i, id }: { i: number; id: string }) => (
                    <Checkbox
                      label={k + ' · ' + id}
                      checked={p[k][i]}
                      disabled={i === 7}
                      onChange={() => set({ ...p, [k]: p[k].map((v, j) => (j === i ? !v : v)) })}
                    />
                  ),
                })),
              ]}
            />
            <p>
              Essential alerts stay enabled. New scan, report and learning updates use web choices.
              Email, scheduled alerts and delivery timing are simulated.
            </p>
          </Panel>
          <Panel title="Delivery preferences">
            {field('digest', 'Email digest', ['Weekly', 'Daily', 'Off'])}
            <TextField
              label="Quiet hours"
              value={p.quiet}
              onChange={(e) => set({ ...p, quiet: e.target.value })}
            />
            {zone}
          </Panel>
        </>
      ) : (
        <>
          <Panel title="Scanner defaults">
            {field('scanner', 'Default scanner', ['Show selection', ...kinds])}
            {field('detail', 'Analysis detail', ['Overview', 'Detailed analysis'])}
            {field('language', 'Explanation language', ['Use language preference', ...languages])}
            {field('formatExport', 'Default export format', ['CSV', 'Print / Save as PDF'])}
          </Panel>
          <Panel title="Analysis preferences">
            <Switch disabled checked={false} label="Automatic OCR" />
            <Switch checked disabled label="Review OCR before analysis" />
            <p>Manual or simulated text review only. No OCR service.</p>
            {toggle(
              'actions',
              'Recommended safety actions',
              'Show a recommendation in the analysis overview. Safety plans remain available.',
            )}
            {toggle(
              'regional',
              'Regional reporting resources',
              'Show India reporting information on results.',
            )}
            <Note title="Sensitive information warning · Always on">
              Core detection rules and risk thresholds cannot be changed.
            </Note>
          </Panel>
        </>
      )}
      <Row>
        <Button onClick={save}>{i18n.t('Save preferences')}</Button>
        <Button
          appearance="secondary"
          onClick={() => {
            set({ ...p, ...Object.fromEntries(groups[view].map((k) => [k, defaults[k]])) });
            choose('en');
            say('Defaults restored in this form. Save to apply.');
          }}
        >
          Restore defaults
        </Button>
      </Row>
      {message && <p role="status">{ui(message)}</p>}
      {view === 'privacy' && (
        <Panel title="Manage your data">
          <strong>Community report visibility</strong>
          <p>Consent is separate for every report. Nothing is published.</p>
          <Row>
            <Button onClick={() => review(true)}>Download personal data</Button>
            <Button
              appearance="destructiveOutline"
              disabled={!rows.length}
              onClick={() => ask(true)}
            >
              Clear scan history
            </Button>
            <Go to="/privacy">Privacy policy</Go>
          </Row>
          <Note tone="warning" title="Sensitive actions">
            Clearing history requires confirmation. Account deletion is available separately.
          </Note>
          <Go to="/settings/account">Account deletion</Go>
        </Panel>
      )}
      {exporting && (
        <Dialog
          copy={{
            title: 'Export personal data?',
            description:
              'Download scan IDs, scores, report statuses and learning activity. Private content and attachments are excluded.',
            cancel: 'Cancel',
            confirm: 'Download summary',
          }}
          onCancel={() => review(false)}
          onConfirm={() => {
            download();
            review(false);
          }}
        />
      )}
      {clear && (
        <Dialog
          copy={{
            title: 'Clear local scan history?',
            description: 'Remove all saved scans, bookmarks and related plans from this session.',
            cancel: 'Cancel',
            confirm: 'Clear history',
            destructive: true,
          }}
          onCancel={() => ask(false)}
          onConfirm={() => {
            remove(rows.map((r) => r.id));
            ask(false);
            say('Local scan history cleared.');
          }}
        />
      )}
    </>
  );
}
