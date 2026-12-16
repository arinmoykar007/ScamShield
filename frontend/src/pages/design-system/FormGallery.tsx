import { useRef, useState, type ReactNode } from 'react';
import * as F from '../../components/ui/forms';
import { Button } from '../../components/ui/buttons';
import { FormSpecimen } from './FormSpecimen';
import { inventory, type Family } from './formInventory';
import './form-gallery.css';

const groups = Object.keys(inventory) as Family[];
const categories = ['Phishing', 'Impersonation', 'Online shopping', 'Other or not sure'].map(
  (label) => ({ label, value: label }),
);
function Example({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action: string;
}) {
  const [result, setResult] = useState('');
  return (
    <form
      className="form-example"
      onChange={() => setResult('')}
      onSubmit={(e) => {
        e.preventDefault();
        setResult('Demo only. Form accepted locally.');
      }}
    >
      <h3 className="ss-type-heading-h4">{title}</h3>
      {children}
      <Button type="submit">{action}</Button>
      <output className="ss-type-caption-default">{result}</output>
    </form>
  );
}
function Examples() {
  const picker = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('en');
  return (
    <div className="form-examples">
      <Example title="Authentication" action="Check sample fields">
        <F.TextField
          label="Email"
          type="email"
          name="email"
          required
          placeholder="name@example.org"
        />
        <F.PasswordField
          label="Password"
          required
          autoComplete="new-password"
          description="Use sample text only."
        />
        <F.OTPField
          label="Email verification code"
          onResend={() => setNotice('Demo only. No code sent.')}
          description={notice || 'Use any six sample digits.'}
        />
      </Example>
      <Example title="Message scan" action="Review message">
        <F.TextArea
          label="Message"
          name="message"
          required
          maxLength={5000}
          description="Use fictional content without personal information."
        />
        <F.Checkbox label="I removed private details" required />
      </Example>
      <Example title="URL scan" action="Check syntax">
        <F.URLField
          label="Suspicious link"
          name="link"
          required
          placeholder="https://example.org"
          description="Only the URL format is checked. No link is visited."
        />
        <F.Radio name="source" label="Message" defaultChecked value="message" />
        <F.Radio name="source" label="Email" value="email" />
      </Example>
      <Example title="Screenshot upload" action="Review selection">
        <F.FileUpload
          label="Drag and drop a screenshot"
          accept="image/png,image/jpeg,image/webp"
          maxBytes={10000000}
          formats="PNG, JPG, JPEG or WEBP · up to 10 MB"
          guidance="Local preview only. Nothing is uploaded."
          onFiles={(files) => setFile(files[0])}
          onReject={() => setFile(undefined)}
          ref={picker}
          required
        />
        {file && (
          <F.FileItem
            status="queued"
            message="Selected locally"
            filename={file.name}
            sizeLabel={file.size + ' bytes'}
            onRemove={() => {
              setFile(undefined);
              if (picker.current) picker.current.value = '';
            }}
          />
        )}
      </Example>
      <Example title="Report" action="Review report">
        <F.Select
          label="Scam category"
          name="category"
          placeholder="Choose a category"
          required
          options={categories}
        />
        <F.TextArea label="Details" size="compact" name="details" optional="Optional" />
      </Example>
      <Example title="History filters" action="Apply filters">
        <F.SearchField
          label="Search history"
          placeholder="Search by keyword"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <output className="ss-type-body-small">
          {['Suspicious invoice', 'Delivery message']
            .filter((s) => s.toLowerCase().includes(query.toLowerCase()))
            .join(' · ') || 'No sample matches'}
        </output>
        <F.DateField label="From date" name="from" min="2020-01-01" max="2030-12-31" />
      </Example>
      <Example title="Profile" action="Preview preferences">
        <F.LanguageSelect value={language} onValueChange={setLanguage} name="language" />
        <F.TextField
          label="Display name"
          name="display"
          lang={language}
          help="Use a fictional name."
          placeholder={language === 'bn' ? 'নাম' : language === 'hi' ? 'नाम' : 'Name'}
        />
        <F.Switch label="Security alerts" name="alerts" />
      </Example>
    </div>
  );
}

export function FormGallery() {
  return (
    <div className="form-gallery">
      <div className="toolbar">
        <h2 className="ss-type-heading-h2">Form components</h2>
        <select
          aria-label="Jump to form family"
          className="ss-type-body-small"
          value=""
          onChange={(e) => document.getElementById('form-' + e.target.value)?.focus()}
        >
          <option value="" disabled>
            Jump to family
          </option>
          {groups.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <p className="ss-type-body-small text-ss-text-secondary">
        Interactive demos with fictional data only. No authentication, scans, uploads or reports are
        sent.
      </p>
      <Examples />
      <h2 className="ss-type-heading-h2">Reference states</h2>
      <p className="ss-type-body-small">
        Static examples. All values, status messages and strength ratings are illustrative.
      </p>
      {groups.map((k) => (
        <section key={k} data-family={k}>
          <h3 id={'form-' + k} tabIndex={-1} className="ss-type-heading-h4">
            {k} · {inventory[k].length}
          </h3>
          <div className="form-samples">
            {inventory[k].map((item) => (
              <article key={item.id}>
                <h4 className="ss-type-label-small text-ss-text-secondary">
                  {item.option === 'Default' && !['TextArea', 'TextField'].includes(k)
                    ? item.state
                    : item.option + ' · ' + item.state}
                </h4>
                <div inert data-node={item.id} data-state={item.state}>
                  <FormSpecimen family={k} {...item} />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
