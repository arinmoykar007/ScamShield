import i18n from 'i18next';
import { ui, numberText } from '../../locales/ui';
import { useDecision } from './useDecision';
import { useState } from 'react';
import { Checkbox, TextArea } from '../../components/ui/forms';
import { Panel, Button, Note, Go, Row, Pick } from '../member/Shared';
import { Facts } from './Controls';
import type { Entry, Section } from './model';
export function Details({ entry: r, section }: { entry: Entry; section: Section }) {
  const decision = useDecision();
  const date = (day: number) =>
    new Date(2026, 11, day).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : i18n.language, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  const [reviewed, check] = useState(false),
    [reply, type] = useState(''),
    [notes, note] = useState(''),
    [agent, assign] = useState(r.agent ?? 'Support 01'),
    [priority, rank] = useState(r.priority ?? 'Medium');
  const report = section === 'reports',
    published = ['Published', 'Archived', 'Removed'].includes(r.status);
  const back = '/admin/' + section + (report && published ? '/published' : '');
  function action(label: string, status: string, extra: Partial<Entry> = {}, disabled = false) {
    const publish = report && status === 'Published';
    return (
      <Button
        disabled={disabled || (publish && !r.consent)}
        appearance={
          /Reject|Suspend|Unpublish|Archive/.test(label) ? 'destructiveOutline' : 'primary'
        }
        onClick={() => {
          if (publish && !reviewed)
            return decision.warn('Confirm consent and redaction before publication.');
          if (label === 'Send reply' && !reply.trim())
            return decision.warn('Enter a fictional reply.');
          decision.request(
            { section, action: label, entry: { ...r, ...extra, status }, reviewed },
            back,
          );
        }}
      >
        {label}
      </Button>
    );
  }
  return (
    <>
      <Row>
        <Go link to={back}>
          Back to list
        </Go>
      </Row>
      {section === 'users' ? (
        <>
          <Panel title="Account profile">
            <Facts
              items={{
                'Name / ID': r.name + ' · ' + r.id,
                Email: r.email + ' · ' + ui(r.verified ? 'Verified' : 'Unverified'),
                Status: ui(r.status),
                Registered: date(10 + Number(r.id.slice(-2)) - 24),
                'Last login': date(16),
                '2FA / sessions': ui('Enabled · 2 active'),
                Activity: numberText(r.scans ?? 0) + ' ' + ui(r.scans === 1 ? 'scan' : 'scans'),
              }}
            />
          </Panel>
          <Panel title="Account action">
            {decision.field}
            <Row>
              {action('Send verification reminder', r.status, {}, r.verified)}
              {r.status === 'Suspended'
                ? action('Restore account', r.verified ? 'Active' : 'Unverified')
                : action('Suspend account', 'Suspended')}
            </Row>
          </Panel>
          <Note title="Privacy boundary">
            Private scan input is masked. Credentials are unavailable. Reminders are simulations
            only.
          </Note>
        </>
      ) : report ? (
        <>
          <Panel title="Private report details">
            <Facts
              items={{
                Report: r.id + ' · ' + r.name,
                'Category / date': ui(r.category) + ' · ' + date(14),
                Status: ui(r.status),
                Evidence: 'Restricted attachment · metadata only',
                Description:
                  r.category === 'SMS' ? 'Threatening message requesting verification' : r.name,
                'Publication consent': ui(r.consent ? 'Granted' : 'Not granted'),
                'Assigned moderator': r.agent,
                'Duplicate check': 'Similar titles require manual review',
              }}
            />
          </Panel>
          <Panel title="Privacy review and public preview">
            <Facts
              items={{
                'Personal information': 'Masked phone and account details',
                'Public title': r.category + ' · Reported warning signs',
                'Public evidence': 'Redacted fictional preview',
                Flags: r.flags,
              }}
            />
            {r.consent ? (
              <Checkbox
                label="Consent confirmed and redaction reviewed"
                checked={reviewed}
                onChange={(e) => check(e.target.checked)}
              />
            ) : (
              <Note tone="warning" title="Publication unavailable">
                No publication consent.
              </Note>
            )}
          </Panel>
          <Panel title="Moderation decision">
            {decision.field}
            <Row>
              {published ? (
                r.status === 'Published' ? (
                  <>
                    {action('Review flags', 'Published', { flags: 0 })}
                    {action('Unpublish', 'Removed')}
                    {action('Archive', 'Archived')}
                  </>
                ) : (
                  action('Restore', 'Published')
                )
              ) : (
                <>
                  {action('Approve publication', 'Published')}
                  {action('Request changes', 'Changes required')}
                  {action('Reject report', 'Rejected')}
                  {action('Escalate', 'Escalated', { agent: 'Moderator 02' })}
                </>
              )}
            </Row>
          </Panel>
        </>
      ) : section === 'analysis' ? (
        <>
          <Panel title="Investigation summary">
            <Facts
              items={{
                'Scan ID': r.id + ' · ' + r.category,
                'Risk score': r.risk,
                Input: 'Masked · access restricted',
                Timestamp: '13 Dec 2026',
                Processing: ui(r.status),
                Duration: r.duration,
              }}
            />
          </Panel>
          {r.status === 'Failed' ? (
            <Note tone="error" title="Analysis failed">
              No score is available. Retry the simulated check.
            </Note>
          ) : r.category === 'URL' ? (
            <Panel title="Indicator contributions">
              <Facts
                items={{
                  'Suspicious URL patterns': '35 points',
                  'Credential request': '30 points',
                  'Unverified domain': '26 points',
                }}
              />
              <p>Sample investigation only. Reputation unavailable.</p>
            </Panel>
          ) : (
            <Note title="Indicator contributions">
              Aggregate score only. Private input is unavailable.
            </Note>
          )}
          <Panel title="Investigation notes">
            <TextArea label="Internal notes" value={notes} onChange={(e) => note(e.target.value)} />
            {decision.field}
            <Row>
              {action('Retry permitted checks', 'Completed', {
                notes,
                risk: r.risk === 'Unknown' ? 'Low · 12' : r.risk,
              })}
              {action('Escalate', 'Escalated', { notes })}
              {action('Mark resolved', 'Resolved', { notes })}
            </Row>
          </Panel>
        </>
      ) : section === 'feedback' ? (
        <Panel title="Resolution">
          <Facts
            items={{ Feedback: r.id, Issue: r.category, 'Scan ID': r.name, Status: ui(r.status) }}
          />
          <Go link to={'/admin/analysis/' + r.name}>
            View investigation
          </Go>
          <p>Feedback is not proof of error.</p>
          {decision.field}
          <Row>
            {action('Assign investigation', 'Review', { agent: 'Security Analyst' })}
            {action('Resolve feedback', 'Resolved')}
          </Row>
        </Panel>
      ) : (
        <>
          <Panel title="Ticket details">
            <Facts
              items={{
                Ticket: r.id + ' · ' + r.name,
                User: 'Fictional member',
                Status: ui(r.status),
                Attachment: 'Restricted screenshot',
                Issue: r.name,
              }}
            />
            <Row>
              <Pick
                label="Priority"
                value={priority}
                set={rank}
                options={['High', 'Medium', 'Low']}
              />
              <Pick
                label="Assigned agent"
                value={agent}
                set={assign}
                options={['Support 01', 'Support 02']}
              />
            </Row>
          </Panel>
          <Panel title="Conversation">
            <p>
              {ui('User')} · {r.name}
            </p>
            <p className="member-text">
              {r.reply || ui('Support · We are investigating the issue.')}
            </p>
          </Panel>
          <Panel title="Reply and internal notes">
            <TextArea
              label="Reply to user"
              value={reply}
              maxLength={1000}
              onChange={(e) => type(e.target.value)}
            />
            <TextArea
              label="Internal note"
              maxLength={500}
              value={notes}
              onChange={(e) => note(e.target.value)}
            />
            {decision.field}
            <Row>
              {action('Save assignment', r.status, { agent, priority, notes })}
              {action('Send reply', 'In progress', {
                reply: [r.reply, reply].filter(Boolean).join('\n'),
                agent,
                priority,
                notes,
              })}
              {action('Escalate', 'Escalated', { agent, priority, notes })}
              {r.status === 'Resolved'
                ? action('Reopen', 'Open')
                : action('Resolve', 'Resolved', { agent, priority, notes })}
            </Row>
          </Panel>
        </>
      )}
      {r.notes && <Note title="Previous internal notes">{r.notes}</Note>}
      {decision.feedback}
    </>
  );
}
