import { ui, numberText } from '../../locales/ui';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/buttons';
import { Select, SearchField, FileUpload } from '../../components/ui/forms';
import { SharedState } from '../../components/ui/feedback/SharedState';
import { Row } from '../../components/ui/layout/Layout';
import { usePreview } from './useMember';
export { Panel } from '../../features/scans/Common';
export { Row, Button };
export function Heading({
  code,
  title,
  description,
}: {
  code: string;
  title: string;
  description?: string;
}) {
  const { t } = useTranslation();
  const learn = code.startsWith('07'),
    settings = code.startsWith('08');
  return (
    <header className="member-heading">
      <strong className="ss-type-button-default">
        {ui(learn ? 'LEARNING CENTRE' : settings ? 'PROFILE & SETTINGS' : 'COMMUNITY')} / {code}
      </strong>
      <h1 className="ss-type-display-small">{t(title)}</h1>
      <p>
        {ui(
          description ??
            (learn
              ? 'Build practical skills for safer online decisions.'
              : 'Manage your ScamShield account and preferences.'),
        )}
      </p>
    </header>
  );
}
export function Go({
  to,
  children,
  primary = false,
  link = false,
}: {
  to: string;
  children: ReactNode;
  primary?: boolean;
  link?: boolean;
}) {
  const nav = useNavigate();
  const { t } = useTranslation();
  return (
    <Button appearance={link ? 'link' : primary ? 'primary' : 'secondary'} onClick={() => nav(to)}>
      {typeof children === 'string'
        ? t(children, { keySeparator: false, nsSeparator: false })
        : children}
    </Button>
  );
}
export function Note({
  title,
  children,
  tone = 'info',
}: {
  title: string;
  children: ReactNode;
  tone?: 'info' | 'good' | 'warning' | 'error';
}) {
  return (
    <aside className="member-note" data-kind={tone}>
      <strong>{ui(title)}</strong>
      <div>{typeof children === 'string' ? ui(children) : children}</div>
    </aside>
  );
}
export function Official({ live = false }: { live?: boolean }) {
  return (
    <Note title="Official reporting">
      {live
        ? ui('No external complaint is filed.')
        : 'This demo does not file complaints with police, banks or government agencies.'}{' '}
      For financial cyber fraud in India, call 1930 or visit{' '}
      <a className="site-link" href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">
        cybercrime.gov.in
      </a>
      .
    </Note>
  );
}
export function Stats({ items }: { items: Record<string, string | number> }) {
  return (
    <div className="scan-four">
      {Object.entries(items).map(([key, value]) => (
        <div className="sd-surface member-stat" key={key}>
          <h3 className="ss-type-heading-h3">{ui(key)}</h3>
          <strong className="ss-type-display-small">
            {typeof value === 'number' ? numberText(value) : value}
          </strong>
        </div>
      ))}
    </div>
  );
}
export function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <strong>
        {ui(label)} · {numberText(value)}%
      </strong>
      <progress aria-label={ui(label)} value={value} max={100} />
    </div>
  );
}
export function Pick({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: string;
  options: readonly string[];
  set: (v: string) => void;
}) {
  return (
    <Select
      label={label}
      value={value}
      options={options.map((value) => ({ value, label: value }))}
      onValueChange={set}
    />
  );
}
export function Search({
  value,
  set,
  placeholder,
}: {
  value: string;
  set: (s: string) => void;
  placeholder: string;
}) {
  return (
    <SearchField
      autoComplete="off"
      label="Search"
      placeholder={placeholder}
      value={value}
      onSearchValue={set}
      onChange={(e) => set(e.target.value)}
    />
  );
}
export function Unavailable({ to, title = 'Content unavailable' }: { to: string; title?: string }) {
  const nav = useNavigate();
  return (
    <SharedState
      state={{
        kind: 'Error',
        tone: 'warning',
        title,
        description: 'This item could not be found in this session.',
        action: 'Back to overview',
      }}
      onAction={() => nav(to)}
    />
  );
}
export function Copy({ text, label }: { text: string; label: string }) {
  const [message, set] = useState('');
  return (
    <Row>
      <Button
        appearance="secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set('Copied');
          } catch {
            set('Clipboard unavailable. Select the text to copy manually.');
          }
        }}
      >
        {label}
      </Button>
      {message && <span role="status">{message}</span>}
    </Row>
  );
}
export function Attachment({
  file,
  set,
  pdf = false,
  label,
}: {
  file?: File;
  set: (f?: File) => void;
  pdf?: boolean;
  label: string;
}) {
  const [error, warn] = useState(''),
    [busy, wait] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(set);
  useLayoutEffect(() => {
    latest.current = set;
  }, [set]);
  const preview = usePreview(file?.type === 'application/pdf' ? undefined : file);
  const limit = pdf ? 10 : 5;
  async function check(f: File) {
    wait(true);
    warn('');
    try {
      const valid =
        f.type === 'application/pdf'
          ? pdf && /\.pdf$/i.test(f.name) && (await f.slice(0, 5).text()) === '%PDF-'
          : f.type === 'image/png'
            ? /\.png$/i.test(f.name)
            : /\.jpe?g$/i.test(f.name);
      if (!valid || !f.size) throw Error();
      if (f.type !== 'application/pdf') {
        const bitmap = await createImageBitmap(f);
        bitmap.close();
      }
      if (input.current) latest.current(f);
    } catch {
      warn('Cannot read this file. Check its format and try again.');
    } finally {
      wait(false);
      if (input.current) input.current.value = '';
    }
  }
  return (
    <>
      {file ? (
        <>
          <Row spread>
            <strong>
              {file.name} · {Math.ceil(file.size / 1024)} KB
            </strong>
            <Button appearance="outline" onClick={() => set()}>
              Remove file
            </Button>
          </Row>
          {preview ? (
            <img className="scan-preview" src={preview} alt="Local attachment preview" />
          ) : file.type === 'application/pdf' ? (
            <p>PDF metadata only. Check the original privately before continuing.</p>
          ) : (
            <p role="status">Preparing preview…</p>
          )}
        </>
      ) : (
        <FileUpload
          ref={input}
          label={label}
          disabled={busy}
          accept={'image/jpeg,image/png' + (pdf ? ',application/pdf' : '')}
          maxBytes={limit * 1024 * 1024}
          formats={'PNG, JPG' + (pdf ? ', PDF' : '') + ' · Up to ' + limit + ' MB'}
          guidance="Local preview only. Use fictional files with all sensitive details removed."
          onFiles={([f]) => void check(f)}
          onReject={() => warn('')}
        />
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
