import { useRef, useState } from 'react';
import {
  AuthPanels,
  CardGroup,
  Container,
  ContentArea,
  PageHeader,
  Section,
  Stack,
} from '../../components/ui/layout/Layout';
import { Button } from '../../components/ui/buttons';
import { Select, TextField } from '../../components/ui/forms';
import { AdminSummaryCard, StatCard, QuickActionCard } from '../../components/ui/cards/Cards';
import { PublicHeader } from '../../components/ui/navigation/Headers';
import { ChartRange, DistributionChart, TrendChart } from '../../components/ui/charts/Charts';
import type { RangeDays } from '../../components/ui/charts/data';
import { Reports, ScanHistory } from '../../components/ui/tables/Records';
import { Dialog, type DialogCopy } from '../../components/ui/feedback/Dialog';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { ToastViewport } from '../../components/ui/feedback/Notifications';
import { useToasts } from '../../components/ui/feedback/useToasts';
import { BrandLogo } from '../../components/shared/brand/BrandLogo';
import { activity, segments, scans, reports } from './dataInventory';
import { states, dialogs } from './feedbackInventory';
import { publicLinks } from './navigationInventory';
import { WorkspaceExample } from './NavigationSpecimen';
import './layout-gallery.css';

const modes = ['Dashboard', 'Admin', 'Public', 'Authentication'] as const;
type Mode = (typeof modes)[number];
const widths = ['Fluid', '1024', '1280', '1366', '1440', '1600', '1920'];
const examples = {
  Ready: null,
  Empty: states[1],
  Loading: states[4],
  Error: states[6],
  Success: states[12],
};
type View = keyof typeof examples;
const headings = {
  en: [
    'Activity overview',
    'Moderation overview',
    'Learn to spot scams',
    'Sign in preview',
    'Illustrative data only. Actions are simulated.',
  ],
  hi: [
    'गतिविधि का अवलोकन',
    'मॉडरेशन का अवलोकन',
    'धोखाधड़ी पहचानना सीखें',
    'साइन इन का पूर्वावलोकन',
    'केवल उदाहरण के लिए। सभी गतिविधियाँ काल्पनिक हैं।',
  ],
  bn: [
    'কার্যকলাপের সারসংক্ষেপ',
    'মডারেশনের সারসংক্ষেপ',
    'প্রতারণা চিনতে শিখুন',
    'সাইন ইন প্রিভিউ',
    'শুধু উদাহরণের জন্য। সব কার্যকলাপ কাল্পনিক।',
  ],
};
const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

function RecordsExample({
  admin,
  inspect,
}: {
  admin: boolean;
  inspect: (row: { id: string; category: string; action: string }) => void;
}) {
  const [days, setDays] = useState<RangeDays>(7);
  const points = activity(days);
  const Metric = admin ? AdminSummaryCard : StatCard;
  const total = points.reduce((sum, p) => sum + p.value, 0);
  return (
    <Stack>
      <CardGroup>
        <Metric
          icon="ScanLine"
          label="Scans"
          value={String(total)}
          description={'Last ' + days + ' days'}
        />
        <Metric
          icon="Activity"
          label="Daily peak"
          value={String(Math.max(...points.map((p) => p.value)))}
          description="Highest daily scan count"
        />
        <Metric
          icon={admin ? 'Flag' : 'History'}
          label={admin ? 'Reports' : 'Scan history'}
          value={String(admin ? reports.length : scans.length)}
          description="Sample records"
        />
      </CardGroup>
      <Section title="Activity samples" actions={<ChartRange days={days} onChange={setDays} />}>
        <p className="ss-type-body-small text-ss-text-secondary">
          Daily counts and scan types use independent sample data.
        </p>
        <CardGroup wide>
          <TrendChart kind="Bar" data={points} days={days} />
          <DistributionChart data={segments(days)} days={days} />
        </CardGroup>
      </Section>
      <Section title={admin ? 'Report queue' : 'Recent scans'}>
        {admin ? (
          <Reports rows={reports} onAction={inspect} />
        ) : (
          <ScanHistory rows={scans} onAction={inspect} />
        )}
      </Section>
    </Stack>
  );
}

export function LayoutGallery() {
  const preview = useRef<HTMLDivElement>(null);
  function recover() {
    setView('Ready');
    preview.current?.focus({ preventScroll: true });
  }
  const [mode, setMode] = useState<Mode>('Dashboard');
  const [language, setLanguage] = useState('en');
  const [width, setWidth] = useState('Fluid');
  const [view, setView] = useState<View>('Ready');
  const [dialog, setDialog] = useState<DialogCopy>();
  const toasts = useToasts();
  const copy = headings[language as keyof typeof headings] ?? headings.en;
  const state = examples[view];
  const admin = mode === 'Admin';
  function notify(title: string) {
    toasts.enqueue({ tone: 'Info', title, description: 'Preview only. No data was changed.' });
  }
  function action(label: string) {
    if (label === 'Sign out') setDialog(dialogs[6]);
    else if (label === 'Sign in' || label === 'Get started') switchMode('Authentication');
    else notify(label);
  }
  function switchMode(next: Mode) {
    setMode(next);
    setView('Ready');
  }
  function inspect(row: { id: string; category: string; action: string }) {
    setDialog({
      title: row.action + ' · ' + row.id,
      description:
        row.category +
        ' · Fictional record. Acknowledging this example only shows a local notification.',
      confirm: 'Acknowledge',
      cancel: 'Close',
    });
  }
  const heading = (
    <PageHeader lang={language} title={copy[modes.indexOf(mode)]} description={copy[4]} />
  );
  const status = state && <SharedState state={state} onAction={recover} />;
  return (
    <div className="lg-preview">
      <Container>
        <Stack gap="field">
          <p className="ss-type-body-small text-ss-text-secondary">
            Development preview · Fictional records and independent chart samples. No authentication
            or live scans. Width is capped by the available space. Language changes the sample
            heading.
          </p>
          <div className="lg-controls">
            <Select
              label="Composition"
              value={mode}
              options={options(modes)}
              onValueChange={(value) => switchMode(value as Mode)}
            />
            <Select
              label="Heading language"
              value={language}
              options={[
                { value: 'en', label: 'English' },
                { value: 'hi', label: 'हिन्दी', lang: 'hi' },
                { value: 'bn', label: 'বাংলা', lang: 'bn' },
              ]}
              onValueChange={setLanguage}
            />
            <Select
              label="Content state"
              options={options(Object.keys(examples))}
              value={view}
              onValueChange={(v) => setView(v as View)}
            />
            <Select
              label="Maximum width"
              options={options(widths)}
              value={width}
              onValueChange={setWidth}
            />
          </div>
        </Stack>
      </Container>
      <div
        className="lg-stage"
        ref={preview}
        tabIndex={-1}
        role="group"
        aria-label={mode + ' example'}
        data-mode={mode}
        style={{ maxWidth: width === 'Fluid' ? '100%' : Number(width) }}
      >
        {mode === 'Public' ? (
          <>
            <PublicHeader links={publicLinks} active="Home" onAction={action} />
            <Container>
              <Stack gap="public">
                {heading}
                {status ?? (
                  <CardGroup>
                    <QuickActionCard
                      title="Suspicious messages"
                      description="Check the sender before you reply."
                      label="Review example"
                      icon="MessageSquare"
                      onClick={() => setDialog(dialogs[8])}
                    />
                    <QuickActionCard
                      title="Unfamiliar links"
                      description="Verify the destination before opening a link."
                      label="Review example"
                      icon="Link"
                      onClick={() => setDialog(dialogs[9])}
                    />
                    <QuickActionCard
                      title="Reporting a scam"
                      description="Remove personal information before sharing evidence."
                      label="Review example"
                      icon="Flag"
                      onClick={() => setDialog(dialogs[10])}
                    />
                  </CardGroup>
                )}
              </Stack>
            </Container>
          </>
        ) : mode === 'Authentication' ? (
          <AuthPanels
            brand={
              <Stack gap="auth">
                <BrandLogo variant="horizontal-dark" height={40} />
                <p className="ss-type-heading-h3">Simulated sign-in</p>
              </Stack>
            }
          >
            <Stack gap="auth">
              {heading}
              {status ?? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    notify('Demo sign-in');
                  }}
                >
                  <Stack gap="field">
                    <TextField
                      label="Example email"
                      type="email"
                      value="taylor@example.org"
                      readOnly
                    />
                    <Button fullWidth type="submit">
                      Try demo
                    </Button>
                  </Stack>
                </form>
              )}
            </Stack>
          </AuthPanels>
        ) : (
          <WorkspaceExample
            key={mode}
            shell
            admin={admin}
            collapsed={false}
            onAction={action}
            locale={{ value: language, change: setLanguage }}
          >
            <ContentArea label={mode + ' preview'}>
              {heading}
              {status ?? <RecordsExample admin={admin} inspect={inspect} />}
            </ContentArea>
          </WorkspaceExample>
        )}
      </div>
      <ToastViewport toasts={toasts} />
      {dialog && (
        <Dialog
          copy={dialog}
          onCancel={() => setDialog(undefined)}
          onConfirm={() => {
            setDialog(undefined);
            notify(dialog.title);
          }}
        />
      )}
    </div>
  );
}
