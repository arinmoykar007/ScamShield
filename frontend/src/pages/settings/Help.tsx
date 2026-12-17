import { Dialog } from '../../components/ui/feedback/Dialog';
import { useState } from 'react';
import { TextArea, TextField } from '../../components/ui/forms';
import { useMember } from '../member/useMember';
import { sensitive, dateLabel } from '../member/model';
import { Panel, Go, Row, Button, Note, Official, Attachment, Pick, Search } from '../member/Shared';
const faq = [
  ['Does low risk guarantee authenticity?', 'No. Verify important requests independently.'],
  ['How do I report an incorrect result?', 'Use Feedback on the analysis result.'],
  ['Can I delete scan history?', 'Use Clear scan history in Privacy & data.'],
  ['Does ScamShield replace official reporting?', 'No. Contact the relevant authorities directly.'],
];
const links = [
  ['Using scam scanners', '/scan'],
  ['Understanding risk scores', '/results'],
  ['Account & security', '/settings/security'],
  ['Privacy & data', '/settings/privacy'],
  ['Community reporting', '/community/guidelines'],
  ['Learning Centre', '/learning'],
];
export function Help({ support }: { support: boolean }) {
  const { tickets, profile, preferences, update } = useMember();
  const [query, set] = useState(''),
    [message, say] = useState(''),
    [more, show] = useState(false);
  const empty = {
    category: 'Technical issue',
    email: profile.email,
    subject: '',
    description: '',
    scan: '',
    file: undefined as File | undefined,
  };
  const [draft, edit] = useState(empty);
  const [confirm, ask] = useState(false);
  function submit() {
    if (
      !draft.description.trim() ||
      !draft.subject.trim() ||
      !/^[-\w.]+@example\.invalid$/i.test(draft.email) ||
      (draft.scan && !/^SS-\d+$/.test(draft.scan))
    )
      return say(
        'Enter a fictional @example.invalid address, subject, description and optional SS- number.',
      );
    if (sensitive(draft.subject + ' ' + draft.description))
      return say('Remove sensitive information and use fictional examples.');
    if (!navigator.onLine) return say('Offline. Your form is retained. Reconnect and retry.');
    ask(true);
  }
  function send() {
    if (!navigator.onLine) throw Error('Offline');
    ask(false);
    const id = 'SUP-' + (105 + tickets.length);
    update({
      tickets: [
        {
          id,
          date: dateLabel(new Date(), preferences.format, preferences.zone),
          category: draft.category,
          subject: draft.subject,
          description: draft.description,
          scan: draft.scan,
          file: draft.file,
          status: 'Submitted locally',
        },
        ...tickets,
      ],
    });
    edit(empty);
    say(id + ' created for this session only. Nothing was sent to support.');
  }
  const match = ([title]: string[]) => title.toLowerCase().includes(query.trim().toLowerCase());
  if (!support)
    return (
      <>
        <Panel title="How can we help you?">
          <Search value={query} set={set} placeholder="Search help articles" />
          <div className="scan-pair">
            {links.filter(match).map(([name, to]) => (
              <Go key={to} to={to}>
                {name}
              </Go>
            ))}
          </div>
          {![...links, ...faq].some(match) && <p>No matching articles. Try another topic.</p>}
        </Panel>
        <Panel title="Frequently asked questions">
          {faq.filter(match).map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              {a}
            </details>
          ))}
        </Panel>
        <Row>
          <Go primary to="/settings/support">
            Contact support
          </Go>
          <Go to="/learning">Learning Centre</Go>
        </Row>
        <Official />
      </>
    );
  return (
    <>
      <Panel title="Submit support request">
        <Note title="Protect your information" tone="warning">
          Local simulation only. Use fictional details. Never include passwords, OTPs or banking
          credentials.
        </Note>
        <Pick
          label="Category"
          options={['Technical issue', 'Account', 'Feedback', 'Other']}
          value={draft.category}
          set={(category) => edit({ ...draft, category })}
        />
        {(['email', 'subject', 'scan'] as const).map((k, i) => (
          <TextField
            key={k}
            autoComplete="off"
            label={['Contact email', 'Subject', 'Related scan ID (optional)'][i]}
            value={draft[k]}
            maxLength={120}
            onChange={(e) => edit({ ...draft, [k]: e.target.value })}
          />
        ))}
        <TextArea
          label="Description"
          maxLength={2000}
          value={draft.description}
          onChange={(e) => edit({ ...draft, description: e.target.value })}
        />
        <Attachment
          label="Optional screenshot"
          file={draft.file}
          set={(file) => edit({ ...draft, file })}
        />
        {message && <p role="status">{message}</p>}
        <Row>
          <Button onClick={submit}>Submit request</Button>
          <Go to="/settings/help">Cancel</Go>
        </Row>
      </Panel>
      {confirm && (
        <Dialog
          copy={{
            title: 'Submit support request?',
            description:
              'Check that the details and attachment contain only fictional information. This request stays in this session.',
            cancel: 'Keep editing',
            confirm: 'Confirm request',
          }}
          onCancel={() => ask(false)}
          onConfirm={send}
        />
      )}
      <Panel title="My support requests">
        {tickets.slice(0, more ? tickets.length : 2).map((t) => (
          <details key={t.id}>
            <summary>
              {t.id} · {t.subject} · {t.status}
            </summary>
            {t.date} · {t.description} {t.scan} {t.file?.name}
          </details>
        ))}
        {!tickets.length && <p>No requests in this session.</p>}
        {tickets.length > 2 && (
          <Button onClick={() => show(!more)}>{more ? 'Show fewer' : 'View my requests'}</Button>
        )}
      </Panel>
    </>
  );
}
