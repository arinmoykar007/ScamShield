import { ui } from '../../locales/ui';
import { useContext } from 'react';
import { ScanContext } from './repository';
import { useState } from 'react';
import { Row } from '../../components/ui/layout/Layout';
import { Button } from '../../components/ui/buttons';
import { Dialog } from '../../components/ui/feedback/Dialog';
import { Panel } from './Common';
import { download, printReport, summary } from './report';
import type { Scan } from './analysis';
export function ExportPanel({
  rows,
  share = false,
  close,
}: {
  rows: Scan[];
  share?: boolean;
  close: () => void;
}) {
  const printFirst =
    useContext(ScanContext)?.member.preferences.formatExport === 'Print / Save as PDF';
  const [include, set] = useState(false);
  const [details, toggle] = useState(true);
  const [review, ask] = useState(false);
  const [message, say] = useState('');
  function send(print: boolean) {
    try {
      if (print) printReport(rows, include, details);
      else download(rows, include, details);
      say(
        print
          ? 'Print requested. Select Save as PDF if your browser offers it.'
          : 'CSV download requested.',
      );
    } catch {
      say('Export unavailable. Check your browser settings and try again.');
    }
  }
  return (
    <Panel title="Export preferences">
      <p>
        {ui('{{total}} selected', { total: rows.length })} ·{' '}
        {ui(
          'Summary includes scan ID, date, type, status, risk and score. Files never include images. Keep downloads private.',
        )}
      </p>
      <label>
        <input type="checkbox" checked={details} onChange={() => toggle(!details)} />{' '}
        {ui('Warning indicators and points')}
      </label>
      <label>
        <input
          type="checkbox"
          checked={include}
          onChange={() => (include ? set(false) : ask(true))}
        />{' '}
        {ui('Include original text (sensitive)')}
      </label>
      {review && (
        <Dialog
          copy={{
            title: 'Review privacy before exporting',
            description:
              'This includes raw submitted text, URLs and email details. Review every selected record for personal information before continuing. Anyone with the file can read it.',
            cancel: 'Keep excluded',
            confirm: 'Include original text',
          }}
          onCancel={() => ask(false)}
          onConfirm={() => {
            set(true);
            ask(false);
          }}
        />
      )}
      <Row>
        <Button
          appearance={printFirst ? 'outline' : 'primary'}
          leadingIcon="Download"
          onClick={() => send(false)}
        >
          Download CSV
        </Button>
        <Button appearance={printFirst ? 'primary' : 'outline'} onClick={() => send(true)}>
          Print / Save as PDF
        </Button>
        <Button appearance="ghost" onClick={close}>
          Close export
        </Button>
      </Row>
      {share && (
        <>
          <strong>{ui('Share summary only')}</strong>
          <p>{summary(rows[0])}</p>
          <Row>
            <Button
              appearance="secondary"
              leadingIcon="Copy"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(summary(rows[0]));
                  say('Summary copied.');
                } catch {
                  say('Clipboard unavailable. Select and copy the summary above.');
                }
              }}
            >
              Copy summary
            </Button>
          </Row>
        </>
      )}
      <p role="status">{ui(message)}</p>
    </Panel>
  );
}
