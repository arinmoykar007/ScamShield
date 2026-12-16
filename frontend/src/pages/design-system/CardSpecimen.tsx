import { useState } from 'react';
import { Button } from '../../components/ui/buttons';
import * as I from '../../components/shared/risk/Indicators';
import { presentation } from '../../components/shared/risk/risk';
import * as C from '../../components/ui/cards/Cards';
import * as S from '../../components/ui/cards/ScanCards';
import * as Content from '../../components/ui/cards/ContentCards';
import type { Specimen } from './cardInventory';
type Props = { item: Specimen; notify: (action: string) => void };
// Time-based examples keep the board's shared Clock icon meaningful across tones.
const statusExamples = {
  Neutral: 'Scheduled',
  Information: 'In progress',
  Success: 'On time',
  Warning: 'Due soon',
  Danger: 'Overdue',
};

const evidenceExamples = {
  Neutral: 'Delivery update',
  Moderate: 'Reply today',
  High: 'Pay to unlock',
  Critical: 'Send your PIN',
  Selected: 'Parcel reference',
};

const scores = { Low: 12, Moderate: 45, High: 72, Critical: 86, Unknown: null };
function BaseExample({
  label,
  notify,
}: {
  label: Extract<Specimen, { family: 'Card/Base' }>['label'];
  notify: Props['notify'];
}) {
  const [selected, setSelected] = useState(label === 'Selected');
  const [expanded, setExpanded] = useState(label === 'Expanded');
  const meta = 'Message scan · SS-1042';
  if (label === 'Selectable' || label === 'Selected')
    return (
      <C.BaseCard
        title="Select this example"
        icon="Shield"
        description="Click to toggle the written selection state."
        body="There are no nested actions on this card."
        meta={meta}
        selected={selected}
        onSelect={setSelected}
        status={selected ? '✓ Selected' : '○ Not selected'}
      />
    );
  if (label === 'Collapsed' || label === 'Expanded')
    return (
      <C.BaseCard
        title="Why was this message flagged?"
        icon="Shield"
        description="Open the card details to separate what was observed from what was inferred."
        body="Observed: the message gives a short deadline and requests a one-time code. Inferred: the sender may be impersonating support. Verify through an official channel."
        expanded={expanded}
        onExpand={setExpanded}
        toggleLabel={expanded ? 'Hide evidence details' : 'Show evidence details'}
      />
    );
  const state =
    label === 'Disabled' || label === 'Error' || label === 'Loading' ? label : 'Default';
  const disabled = state === 'Disabled' || state === 'Loading';
  return (
    <C.BaseCard
      title="Review scan details"
      icon="Shield"
      density={label === 'Compact' || label === 'Spacious' ? label : 'Default'}
      state={state}
      description="A reusable surface for scan information and related actions."
      body="The scan found no urgent warning indicators. Review the original message before taking action."
      meta={meta}
      status={
        {
          Default: 'Scan complete',
          Disabled: 'Temporarily disabled',
          Loading: 'Loading details…',
          Error: 'Unable to load details',
        }[state]
      }
      footer={
        <>
          <Button size="small" disabled={disabled} onClick={() => notify('View scan')}>
            View scan
          </Button>
          <Button
            size="small"
            disabled={disabled}
            appearance="secondary"
            onClick={() => notify('Dismiss')}
          >
            Dismiss
          </Button>
        </>
      }
    />
  );
}
const explanations = {
  en: 'The message threatens to suspend access, gives a short deadline and asks for a one-time code. Those are warning signs, but they do not establish who sent it. Open your bank’s official app or use a known phone number instead of the message link.',
  hi: 'संदेश में खाता बंद करने की धमकी दी गई है और तुरंत एक बार का कोड माँगा गया है। ये चेतावनी के संकेत हैं। इनसे भेजने वाले की पहचान की पुष्टि नहीं होती। संदेश में दिए लिंक के बजाय बैंक का आधिकारिक ऐप खोलें या किसी परिचित नंबर पर कॉल करें।',
  bn: 'বার্তায় অ্যাকাউন্ট বন্ধ করার হুমকি দিয়ে অল্প সময়ের মধ্যে একবার ব্যবহারযোগ্য কোড চাওয়া হয়েছে। এগুলি সতর্কতার লক্ষণ। এগুলি থেকে প্রেরকের পরিচয় জানা যায় না। বার্তার লিঙ্কের বদলে ব্যাঙ্কের অফিসিয়াল অ্যাপ খুলুন বা পরিচিত নম্বরে ফোন করুন।',
};
function ExplanationExample({ label, notify }: { label: string; notify: Props['notify'] }) {
  const [language, setLanguage] = useState<keyof typeof explanations>(
    label === 'Hindi' ? 'hi' : label === 'Bengali' ? 'bn' : 'en',
  );
  const state = label === 'Loading' || label === 'Unavailable' ? label : 'Ready';
  const text =
    state === 'Loading'
      ? 'Preparing the sample explanation…'
      : state === 'Unavailable'
        ? 'Explanation unavailable. Review the observed evidence independently.'
        : explanations[language] +
          (label === 'Long'
            ? ' Keep the message for your own records. Check the reference through a separate channel. Never send a verification code in response to an unexpected request. Reference SS-1042 · सहायता · সহায়তা.'
            : '');
  return (
    <S.AIExplanationCard
      title="AI explanation"
      meta="Why this fictional banking message was flagged"
      language={language}
      onLanguage={setLanguage}
      state={state}
      text={text}
      references="Evidence: short deadline · request for a one-time code"
      limitation="AI-generated explanations may be incomplete or incorrect. They are not proof of fraud."
      onRegenerate={() => notify('Regenerate')}
      onCopy={() => notify('Copy')}
      onHelpful={() => notify('Helpful')}
    />
  );
}

const tasks: S.SafetyItem[] = [
  {
    id: 'links',
    icon: 'Link',
    label: 'Do not click suspicious links.',
    description: 'Open an official app or enter a known address instead.',
    priority: 'Priority: do first',
  },
  {
    id: 'otp',
    icon: 'Lock',
    label: 'Do not share passwords or OTPs.',
    description: 'Keep sign-in and verification information private.',
  },
  {
    id: 'verify',
    icon: 'ShieldCheck',
    label: 'Verify the sender using official contact details.',
    description: 'Use a phone number or website you already trust.',
  },
  {
    id: 'report',
    icon: 'Flag',
    label: 'Report the suspicious message if appropriate.',
    description: 'Use your platform’s reporting options.',
  },
  {
    id: 'support',
    icon: 'Info',
    label: 'Contact the relevant institution if sensitive information has already been shared.',
    description: 'Use its official support or fraud channel.',
  },
];
function ChecklistExample({ label, notify }: { label: string; notify: Props['notify'] }) {
  const [checked, setChecked] = useState(label === 'Completed');
  const [completed, setCompleted] = useState(['links', 'otp']);
  if (label !== 'Default')
    return (
      <S.SafetyActionCard
        item={{ ...tasks[0], disabled: label === 'Disabled' }}
        checked={checked}
        onChange={setChecked}
      />
    );
  return (
    <S.SafetyPlanCard
      title="Recommended safety actions"
      meta="Practical next steps · completion does not guarantee safety"
      items={tasks.map((t) =>
        t.id === 'support' ? { ...t, onSupport: () => notify('Find official support') } : t,
      )}
      completed={completed}
      onChange={setCompleted}
    />
  );
}
const details = {
  'Reputation flagged': 'Reputation warning returned · suspicious redirect wording.',
  'No known reputation warning':
    'No warning was returned. This does not establish that the address is safe.',
  'Reputation unavailable': 'The service did not respond. Reputation is unknown.',
  'Insufficient information': 'There is too little information to assess this address.',
  'Invalid URL': 'The address could not be parsed. No check was performed.',
  'Partial reputation results': 'Only some sources responded. Results are incomplete.',
};
export function CardSpecimen({ item, notify }: Props) {
  const { family, label } = item;
  switch (family) {
    case 'Risk/Badge':
      return <I.RiskBadge severity={label} size={item.size} />;
    case 'Risk/Score':
      return <I.RiskScore score={12} size={label} />;
    case 'Risk/Gauge':
      return <I.RiskGauge score={scores[label]} />;
    case 'Risk/ProgressBar':
      return (
        <I.RiskProgressBar score={label === 'Unknown' ? null : Number(label)} size={item.size} />
      );
    case 'Risk/EvidenceHighlight':
      return <I.EvidenceHighlight treatment={label} text={evidenceExamples[label]} />;
    case 'Status/Badge':
      return <I.StatusBadge tone={label} size={item.size} label={statusExamples[label]} />;
    case 'Card/Base':
      return <BaseExample label={label} notify={notify} />;
    case 'Card/Stat':
      return (
        <C.StatCard
          label="Total scans"
          value="128"
          description="Across all scan types."
          icon="Activity"
          comparison={{
            meaning: label,
            change: '+12 scans',
            direction: '↑',
            period: 'vs. prior month',
          }}
        />
      );
    case 'Card/QuickAction':
      return (
        <C.QuickActionCard
          title="Scan a message"
          icon="MessageSquare"
          description="Check a suspicious chat or text message for warning indicators."
          label="Start scan"
          disabled={label === 'Disabled'}
          onClick={() => notify('Start scan')}
        />
      );
    case 'Card/ScanResult':
      return (
        <S.ScanResultCard
          title="Message scan result"
          meta="SS-1042 · 18 Apr 2026, 10:12"
          score={scores[label]}
          summary={
            presentation[label].description +
            ' Verify unexpected requests through an official channel.'
          }
          onEvidence={() => notify('View evidence')}
          onCopy={() => notify('Copy summary')}
        />
      );
    case 'Card/ScanHistory':
      return (
        <S.ScanHistoryCard
          title="Message scan"
          meta="Message · 18 Apr 2026, 10:12 · SS-1042"
          score={12}
          density={label}
          preview="Delivery update · [details hidden]"
          onView={() => notify('View scan details')}
        />
      );
    case 'Card/Evidence':
      return (
        <S.EvidenceCard
          title="Observed indicator"
          meta="Observed text · fictional sample"
          severity={label}
          phrase="Fictional excerpt"
          interpretation="This wording may be a warning indicator. Verify independently."
          recommendation="Verify through a trusted, official channel."
        />
      );
    case 'Card/AIExplanation':
      return <ExplanationExample label={label} notify={notify} />;
    case 'Card/SafetyPlan':
    case 'Card/SafetyAction':
      return <ChecklistExample label={label} notify={notify} />;
    case 'Card/URLReputation':
      return (
        <Content.URLReputationCard
          title="URL reputation"
          meta="Illustrative reputation response"
          result={label}
          defanged={
            label === 'Invalid URL' ? 'hxxps://[invalid' : 'hxxps://verify[.]example[.]com/account'
          }
          domain={label === 'Invalid URL' ? 'Domain unavailable' : 'Domain: verify[.]example[.]com'}
          details={details[label]}
          https={
            label === 'Invalid URL'
              ? 'HTTPS information unavailable.'
              : 'HTTPS observed. Encryption does not verify identity.'
          }
          service="Simulated response · 18 Apr 2026, 10:20"
          onCopy={() => notify('Copy defanged URL')}
        />
      );
    case 'Card/CommunityReport':
      return (
        <Content.CommunityReportCard
          title="Fake delivery scam"
          meta="Delivery impersonation"
          state={label}
          allegation="A message allegedly requested a fee for an undelivered parcel."
          author="Anonymous · 18 Apr 2026, 09:30"
          evidence="Excerpt: unexpected redelivery fee."
          helpful="4 people marked this helpful"
          onView={() => notify('View report')}
        />
      );
    case 'Card/LearningArticle':
      return (
        <Content.LearningArticleCard
          title="How to identify phishing emails"
          description="Learn to verify senders, links and unexpected requests."
          category="Email safety"
          duration="5 min read · Beginner"
          onStart={() => notify('Read article')}
        />
      );
    case 'Card/Quiz':
      return (
        <Content.QuizCard
          title="Can you spot a scam?"
          description="Look for clues in a set of fictional messages."
          category="Core skills"
          duration="6 questions · 4 min · Beginner"
          onStart={() => notify('Start quiz')}
        />
      );
    case 'Card/AdminSummary':
      return (
        <C.AdminSummaryCard
          label="Pending reports"
          value="18"
          icon="Activity"
          description="Awaiting moderation."
        />
      );
    case 'Card/SystemStatus':
      return (
        <Content.SystemStatusCard
          title="Analysis service"
          status={label}
          description="Illustrative service condition."
          updated="Illustrative · 18 Apr 2026, 10:30"
        />
      );
    case 'Card/EmptyState':
      return (
        <Content.EmptyStateCard
          title="No scans yet"
          description="Your scans will appear here after you start one."
          primary="Start a scan"
          onPrimary={() => notify('Start a scan')}
        />
      );
    case 'Card/ErrorState':
      return (
        <Content.ErrorStateCard
          title="Analysis failed"
          description="The scan did not finish. Try again or review the source through an official channel."
          primary="Retry analysis"
          onPrimary={() => notify('Retry analysis')}
          secondary={{ label: 'Review source', onClick: () => notify('Review source') }}
        />
      );
    case 'Card/Skeleton':
      return <Content.SkeletonCard pattern={label} label={'Loading ' + label} />;
  }
}
