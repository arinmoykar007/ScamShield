import * as F from '../../components/ui/forms';
import type { Family, Specimen } from './formInventory';

const languages: F.Option[] = [
  { label: 'English', value: 'en', lang: 'en' },
  { label: 'हिन्दी — Hindi', value: 'hi', lang: 'hi' },
  { label: 'বাংলা — Bengali', value: 'bn', lang: 'bn' },
];
const categories = ['Phishing', 'Impersonation', 'Online shopping', 'Other or not sure'].map(
  (label) => ({ label, value: label }),
);
const privacy = 'Remove passwords, OTPs and sensitive personal information.';
const noop = () => undefined;
export function FormSpecimen({ family, state, option, id }: Specimen & { family: Family }) {
  const disabled = state === 'Disabled',
    readOnly = state === 'ReadOnly',
    filled = state === 'Filled' || readOnly,
    invalid = state === 'Error',
    success = state === 'Success';
  const base = { disabled, readOnly };
  const status =
    state === 'Uploading'
      ? 'uploading'
      : state === 'Uploaded'
        ? 'uploaded'
        : invalid
          ? 'error'
          : undefined;
  switch (family) {
    case 'TextField': {
      const text = 'Choose a value or enter text.';
      return (
        <F.TextField
          {...base}
          size={option === 'Small' ? 'small' : option === 'Large' ? 'large' : 'default'}
          label="Field label"
          placeholder="Enter a value"
          defaultValue={filled ? 'Enter a value' : ''}
          description={text}
          error={invalid ? text : undefined}
          success={success ? text : undefined}
        />
      );
    }
    case 'PasswordField':
      return (
        <F.PasswordField
          disabled={disabled}
          label="Password"
          defaultVisible={option === 'Visible'}
          defaultValue={
            filled || invalid ? (option === 'Visible' ? 'Design-example only' : '••••••••••••') : ''
          }
          placeholder="Enter your password"
          description={
            disabled
              ? 'Password entry is unavailable.'
              : 'Use a unique passphrase or a password manager.'
          }
          error={invalid ? 'Try a longer, unique passphrase.' : undefined}
        />
      );
    case 'SearchField':
      return (
        <F.SearchField
          disabled={disabled}
          label="Search history"
          placeholder="Search by keyword"
          defaultValue={filled ? 'suspicious invoice' : ''}
          description={disabled ? 'Search is unavailable.' : 'Search titles and scan descriptions.'}
        />
      );
    case 'URLField':
      return (
        <F.URLField
          disabled={disabled}
          label="Suspicious link"
          placeholder="https://example.org"
          defaultValue={filled ? 'https://example.org/offer' : invalid ? 'https://' : ''}
          description="ScamShield checks the link without asking you to visit it."
          error={invalid ? 'Enter a complete URL, including the domain.' : undefined}
        />
      );
    case 'TextArea': {
      const hint = 'Paste or type the message you want to check.';
      return (
        <F.TextArea
          {...base}
          label="Message"
          placeholder={hint}
          defaultValue={filled ? hint : ''}
          size={option === 'Compact' ? 'compact' : option === 'Large' ? 'large' : 'default'}
          maxLength={5000}
          description={privacy}
          error={invalid ? 'Enter a message before continuing.' : undefined}
          success={success ? 'Message meets the input requirements. You can continue.' : undefined}
        />
      );
    }
    case 'Select':
    case 'LanguageSelect': {
      const language = family === 'LanguageSelect';
      const value = languages.find((l) => l.label.includes(option))?.value;
      return (
        <div className="sf-preview-select">
          {language ? (
            <F.LanguageSelect defaultValue={value} />
          ) : (
            <F.Select
              options={categories}
              value={state === 'Selected' ? 'Phishing' : undefined}
              label="Scam category"
              placeholder="Choose a category"
              disabled={disabled}
              error={invalid ? '' : undefined}
            />
          )}
          {state === 'Open' && (
            <div className="sf-menu" role="listbox" aria-label={family}>
              {(language ? languages : categories).map((o) => (
                <F.SelectOption key={o.value} {...o} selected={o.value === value} />
              ))}
            </div>
          )}
        </div>
      );
    }
    case 'SelectOption':
      return (
        <F.SelectOption
          value="phishing"
          label="Phishing"
          selected={state === 'Selected'}
          active={state === 'Focus'}
          disabled={disabled}
        />
      );
    case 'Checkbox':
      return (
        <F.Checkbox
          label="Remember me"
          defaultChecked={option === 'Checked'}
          indeterminate={option === 'Indeterminate'}
          disabled={disabled}
        />
      );
    case 'Radio':
      return (
        <F.Radio label="Phishing" defaultChecked={option === 'Selected'} disabled={disabled} />
      );
    case 'Switch':
      return (
        <F.Switch label="Security alerts" defaultChecked={option === 'On'} disabled={disabled} />
      );
    case 'FileUpload':
      return (
        <F.FileUpload
          status={status}
          disabled={disabled}
          label={
            disabled
              ? 'Screenshot upload unavailable'
              : status === 'uploading'
                ? 'Uploading screenshot…'
                : status === 'uploaded'
                  ? 'Screenshot uploaded'
                  : 'Drag and drop a screenshot'
          }
          message={
            invalid
              ? 'Unsupported file type. Choose PNG, JPG, JPEG or WEBP.'
              : status === 'uploaded'
                ? 'Screenshot ready for OCR.'
                : 'Upload in progress.'
          }
          formats="PNG, JPG, JPEG or WEBP · up to 10 MB"
          guidance="Remove passwords, one-time codes and personal details."
          onFiles={noop}
        />
      );
    case 'FileItem':
      return (
        <F.FileItem
          filename="suspicious-message.png"
          sizeLabel="1.8 MB"
          status={status ?? 'queued'}
          progress={25}
          onRemove={noop}
          onRetry={noop}
          message={
            invalid
              ? 'Upload failed. Retry or remove this attachment.'
              : status === 'uploading'
                ? 'Uploading…'
                : status === 'uploaded'
                  ? 'Uploaded · ready for OCR'
                  : 'Queued for upload'
          }
        />
      );
    case 'OTPField':
      return (
        <F.OTPField
          label="Email verification code"
          disabled={disabled}
          defaultValue={
            state === 'Partially filled' ? '724' : state === 'Complete' || invalid ? '724195' : ''
          }
          error={invalid ? 'Invalid code. Check the digits and try again.' : undefined}
          onResend={noop}
        />
      );
    case 'PasswordStrength': {
      const score = ['Neutral', 'Weak', 'Fair', 'Strong'].indexOf(state);
      return (
        <F.PasswordStrength
          level={state.toLowerCase() as F.Strength}
          label={score ? 'Illustrative strength: ' + state : 'Strength: not assessed'}
          heading="Sample checklist (not evaluated)"
          guidance={[
            'Use at least 15 characters.',
            'Avoid names and common phrases.',
            'Use a password unique to this account.',
          ].map((text, i) => ({
            text: (!score ? 'Not checked: ' : i < score ? 'Met: ' : 'Unmet: ') + text,
            met: score ? i < score : undefined,
          }))}
        />
      );
    }
    case 'DateField':
      return (
        <F.DateField
          label="Date"
          disabled={disabled}
          defaultValue={filled ? '2026-03-18' : ''}
          error={invalid ? 'Error: Enter a valid date.' : undefined}
          description="Use the date format shown by your browser."
        />
      );
    case 'FieldLabel':
      return <F.FieldLabel htmlFor={id} label="Field label" />;
    case 'HelperText':
      return (
        <F.HelperText tone={state.toLowerCase() as F.Tone}>
          Add guidance or a validation message.
        </F.HelperText>
      );
  }
}
