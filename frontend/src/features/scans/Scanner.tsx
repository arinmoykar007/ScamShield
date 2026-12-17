import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageHeader, Row } from '../../components/ui/layout/Layout';
import {
  TextField,
  URLField,
  TextArea,
  LanguageSelect,
  FileUpload,
} from '../../components/ui/forms';
import { Button } from '../../components/ui/buttons';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { analyse, kinds, original, validate, maxBytes, type Input } from './analysis';
import { Choices, Hint, Panel } from './Common';
import { useScans } from './repository';

const descriptions = {
  Message: 'Paste a suspicious SMS, chat or social media message.',
  Email: 'Review sender details and email content.',
  Screenshot: 'Choose a local PNG or JPG. Nothing is uploaded.',
  URL: 'Paste a suspicious address without opening it.',
};
function Preview({ file, invalid }: { file: File; invalid: () => void }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <img
      className="scan-preview"
      ref={ref}
      alt="Local screenshot for text review"
      onError={invalid}
    />
  );
}
function Processing({ finish, cancel }: { finish: () => void; cancel: () => void }) {
  useEffect(() => {
    const timer = setTimeout(finish, 1500);
    return () => clearTimeout(timer);
  }, [finish]);
  return (
    <>
      <SharedState
        state={{
          kind: 'Processing',
          tone: 'brand',
          title: 'Analysing your content',
          description: 'Simulating a local review of warning indicators. No live checks.',
        }}
      />
      <Row>
        <Button appearance="outline" onClick={cancel}>
          Cancel scan
        </Button>
      </Row>
      <Hint title="Please keep this page open">
        Missing information is never evidence of safety.
      </Hint>
    </>
  );
}
export function Scanner() {
  const { draft, patch, member } = useScans();
  const [selection, choose] = useState(false);
  const { scanner } = member.preferences;
  if (!draft && !selection && kinds.some((k) => k === scanner))
    return (
      <Editor initial={{ kind: scanner as Input['kind'], text: '' }} close={() => choose(true)} />
    );
  if (!draft)
    return (
      <>
        <PageHeader
          title="New scan"
          description="Choose the type of suspicious content you want to analyse."
        />
        <Privacy />
        <h3 className="ss-type-heading-h3">Choose a scanner</h3>
        <Choices />
        <Next />
      </>
    );
  return <Editor initial={draft} close={() => patch({ draft: undefined })} />;
}
function Privacy() {
  return (
    <Hint title="Protect your information">
      Remove passwords, OTPs and unnecessary personal details before continuing. Use fictional
      examples only.
    </Hint>
  );
}
function Next() {
  return (
    <Hint title="What happens next?">
      Review your input before local simulation. Verify independently before acting. Results do not
      guarantee safety.
    </Hint>
  );
}
function Editor({ initial, close }: { initial: Input; close: () => void }) {
  const { patch, next, language, finishScan } = useScans();
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const [input, set] = useState(initial);
  const [file, choose] = useState<File>();
  const [error, warn] = useState('');
  const [stage, show] = useState<'input' | 'review' | 'confirm' | 'processing'>(
    initial.kind === 'Screenshot' && initial.text ? 'review' : 'input',
  );
  const [failure, fail] = useState(false);
  const lang = language || i18n.language;
  const review = stage === 'review',
    confirm = stage === 'confirm';
  const { kind, text } = input;
  const upload = kind === 'Screenshot' && stage === 'input';
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    heading.current?.closest('.sl-area')?.scrollTo?.(0, 0);
    heading.current?.focus();
  }, [stage]);
  function change(value: Partial<Input>) {
    warn('');
    set({ ...input, ...value });
  }
  function invalid() {
    choose(undefined);
    warn('Unable to preview this image. Choose a valid PNG or JPG.');
  }
  function finish() {
    const current = analyse(input, 'SS-' + next, Date.now(), failure ? 'failure' : 'normal');
    finishScan(current, lang);
    navigate('/results');
  }
  if (stage === 'processing') return <Processing finish={finish} cancel={() => show('confirm')} />;
  return (
    <>
      <div ref={heading} tabIndex={-1}>
        <PageHeader
          title={
            confirm ? 'Review your scan' : review ? 'Review extracted text' : kind + ' scanner'
          }
          description={
            confirm
              ? 'Check the content before submitting it for analysis.'
              : review
                ? 'Simulated extraction only. Enter text manually or edit the sample. No OCR was performed.'
                : descriptions[kind]
          }
        />
      </div>
      <Privacy />
      <form
        noValidate
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          if (upload) {
            if (!file) return warn('Choose a PNG or JPG to continue.');
            show('review');
            return;
          }
          const issue = validate(input);
          if (issue) return warn(issue);
          show(confirm ? 'processing' : 'confirm');
        }}
      >
        <Panel title={confirm ? 'Content preview' : undefined}>
          {confirm ? (
            <>
              <div dir="auto" className="scan-original">
                {original(input)}
              </div>
              <LanguageSelect
                label="Explanation language"
                value={lang}
                onValueChange={(language) => patch({ language })}
              />
              <label>
                <input type="checkbox" checked={failure} onChange={(e) => fail(e.target.checked)} />{' '}
                Simulate an analysis failure for this run
              </label>
            </>
          ) : (
            <>
              {kind === 'Email' && (
                <>
                  <TextField
                    label="Sender address"
                    type="email"
                    placeholder="sender@example.invalid"
                    required
                    maxLength={254}
                    value={input.sender ?? ''}
                    onChange={(e) => change({ sender: e.target.value })}
                  />
                  <TextField
                    label="Subject"
                    required
                    placeholder="Enter email subject"
                    maxLength={200}
                    value={input.subject ?? ''}
                    onChange={(e) => change({ subject: e.target.value })}
                  />
                </>
              )}
              {upload ? (
                <FileUpload
                  label="Drop your screenshot here"
                  accept="image/png,image/jpeg"
                  maxBytes={maxBytes}
                  formats="PNG or JPG · Up to 5 MiB"
                  guidance="Manual text review or simulated sample only. No OCR."
                  onReject={() => {
                    choose(undefined);
                    warn('');
                  }}
                  onFiles={([f]) => {
                    if (
                      !f.size ||
                      !(
                        (/\.jpe?g$/i.test(f.name) && f.type === 'image/jpeg') ||
                        (/\.png$/i.test(f.name) && f.type === 'image/png')
                      )
                    )
                      return invalid();
                    choose(f);
                    change({ text: '' });
                  }}
                />
              ) : null}
              {file && <Preview file={file} invalid={invalid} />}
              {review && (
                <Row spread>
                  <strong>
                    {file ? 'Manual transcription' : 'Previously reviewed text'} · No OCR
                  </strong>
                  <Button
                    appearance="outline"
                    size="small"
                    onClick={() =>
                      change({
                        text: 'Verify your account immediately. Send your verification code.',
                      })
                    }
                  >
                    Use simulated sample
                  </Button>
                </Row>
              )}
              {!upload &&
                (kind === 'URL' ? (
                  <URLField
                    label="Website address"
                    placeholder="https://example.invalid"
                    description="The address will never be opened. Live reputation is unavailable."
                    required
                    maxLength={5000}
                    value={text}
                    onChange={(e) => change({ text: e.target.value })}
                  />
                ) : (
                  <TextArea
                    label={
                      review
                        ? 'Extracted text · editable'
                        : kind === 'Email'
                          ? 'Email body'
                          : 'Message text'
                    }
                    size={kind === 'Message' ? 'large' : 'default'}
                    required
                    maxLength={5000}
                    placeholder={
                      review
                        ? 'Type the text shown in your screenshot'
                        : 'Paste your ' + kind.toLowerCase() + ' here'
                    }
                    value={text}
                    onChange={(e) => change({ text: e.target.value })}
                  />
                ))}
            </>
          )}
          {error && (
            <p className="scan-error" role="alert">
              {error}
            </p>
          )}
          <Row spread>
            <Button
              appearance="ghost"
              leadingIcon="ChevronLeft"
              onClick={() => {
                warn('');
                if (confirm) show(kind === 'Screenshot' ? 'review' : 'input');
                else if (review) show('input');
                else close();
              }}
            >
              {confirm ? 'Edit input' : review ? 'Change image' : 'All scanners'}
            </Button>
            <Button type="submit" trailingIcon="ChevronRight">
              {confirm
                ? 'Start analysis'
                : upload
                  ? 'Review screenshot'
                  : review
                    ? 'Review scan'
                    : 'Review ' + (kind === 'URL' ? kind : kind.toLowerCase())}
            </Button>
          </Row>
        </Panel>
      </form>
      <Next />
    </>
  );
}
