import { Heading, Panel, Official, Row, Go } from '../member/Shared';
export function Guidelines({ live = false }: { live?: boolean }) {
  return (
    <>
      <Heading
        code="06.11"
        title="Community guidelines"
        description="Report responsibly and protect personal information."
      />
      <Panel title="Report responsibly">
        Describe your own experience accurately. Avoid unsupported accusations.
      </Panel>
      <Panel title="Protect personal information">
        Remove names, phone numbers, addresses, passwords, OTPs and financial credentials.
      </Panel>
      <Panel title="Prohibited content">
        No harassment, doxxing, threats, spam or malicious links.
      </Panel>
      <Panel title="Moderation">
        {live
          ? 'Only moderated category and platform summaries appear here. Reports are unverified.'
          : 'Real moderation would require a service. Approval would not establish fraud.'}
      </Panel>
      <Official live={live} />
      <Row>
        <Go to="/report" primary>
          Report a scam
        </Go>
        <Go to="/community">Back to community</Go>
      </Row>
    </>
  );
}
