import { useState } from 'react';
import { ui } from '../../locales/ui';
import { Panel, Go, Row, Note, Official, Search } from '../member/Shared';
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
export function HelpTopics({ live = false }: { live?: boolean }) {
  const [query, set] = useState('');
  const match = ([title]: string[]) => ui(title).toLowerCase().includes(query.trim().toLowerCase());

  return (
    <>
      <Panel title="How can we help you?">
        <Search value={query} set={set} placeholder="Search help articles" />
        <div className="scan-pair">
          {links.filter(match).map(([name, to]) => (
            <Panel key={to} title={name}>
              <Go primary to={to}>
                Open topic
              </Go>
            </Panel>
          ))}
        </div>
        {![...links, ...faq].some(match) && <p>No matching articles. Try another topic.</p>}
      </Panel>
      <Panel title="Frequently asked questions">
        {faq.filter(match).map(([q, a]) => (
          <details key={q}>
            <summary>{ui(q)}</summary>
            {ui(
              live && q === 'Can I delete scan history?'
                ? 'Select saved scans in Scan history and choose Delete selected.'
                : a,
            )}
          </details>
        ))}
      </Panel>
      <Row>
        <Go primary to="/settings/support">
          Contact support
        </Go>
        <Go to="/learning">Learning Centre</Go>
      </Row>
      {live ? (
        <Note title="Privacy" tone="warning">
          Remove personal information before sending content to the server.
        </Note>
      ) : (
        <Official />
      )}
    </>
  );
}
