import { useId, useState, type ComponentPropsWithRef } from 'react';
import { Button } from '../buttons';
import { HelperText } from './Field';

export type OTPProps = Omit<
  ComponentPropsWithRef<'input'>,
  'value' | 'defaultValue' | 'size' | 'type' | 'children'
> & {
  label: string;
  value?: string;
  defaultValue?: string;
  error?: string;
  description?: string;
  onResend?: () => void;
  resendLabel?: string;
  onValueChange?: (code: string) => void;
};
const digits = (s: string) => s.replace(/[^0-9]/g, '').slice(0, 6);
export function OTPField({
  label,
  id,
  description,
  error,
  onResend,
  resendLabel = 'Resend code',
  value,
  defaultValue = '',
  onChange,
  onSelect,
  onPaste,
  onValueChange,
  ...native
}: OTPProps) {
  const generated = useId(),
    key = id ?? generated;
  const [local, setLocal] = useState(digits(defaultValue));
  const [cursor, setCursor] = useState(0);
  const code = digits(value ?? local),
    complete = code.length === 6;
  const message =
    error ??
    description ??
    (native.disabled
      ? 'Code entry is currently unavailable.'
      : complete
        ? 'Code complete. Ready to verify.'
        : 'Enter the six-digit code sent to your email.');
  return (
    <div
      role="group"
      aria-labelledby={key + '-label'}
      className="sf-otp"
      data-disabled={native.disabled}
    >
      <label className="ss-type-label-default" id={key + '-label'} htmlFor={key}>
        {label}
      </label>
      <div className="sf-cells">
        <input
          autoComplete="one-time-code"
          {...native}
          id={key}
          inputMode="numeric"
          pattern="[0-9]{6}"
          type="text"
          value={code}
          aria-describedby={[native['aria-describedby'], key + '-hint'].filter(Boolean).join(' ')}
          aria-invalid={!!error || native['aria-invalid']}
          onSelect={(e) => {
            setCursor(e.currentTarget.selectionStart ?? 0);
            onSelect?.(e);
          }}
          onPaste={(e) => {
            onPaste?.(e);
            if (e.defaultPrevented || native.readOnly) return;
            const pasted = digits(e.clipboardData.getData('text'));
            e.preventDefault();
            if (!pasted) return;
            const el = e.currentTarget;
            if (pasted.length === 6) el.select();
            el.setRangeText(pasted, el.selectionStart ?? 0, el.selectionEnd ?? 0, 'end');
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }}
          onChange={(e) => {
            const input = e.currentTarget,
              at = input.selectionStart ?? 0,
              next = digits(input.value);
            if (input.value !== next) {
              input.value = next;
              input.setSelectionRange(Math.min(at, next.length), Math.min(at, next.length));
            }
            setCursor(input.selectionStart ?? 0);
            setLocal(next);
            onValueChange?.(next);
            onChange?.(e);
          }}
        />
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className="ss-type-button-large"
            data-current={Math.min(cursor, 5) === i}
            aria-hidden="true"
            onMouseDown={(e) => {
              const el = e.currentTarget.parentElement?.querySelector('input');
              if (!el || el.disabled) return;
              e.preventDefault();
              el.focus();
              el.setSelectionRange(i, i + 1);
              setCursor(Math.min(i, code.length));
            }}
          >
            {code[i]}
          </span>
        ))}
      </div>
      <HelperText
        id={key + '-hint'}
        tone={error ? 'error' : 'neutral'}
        icon={error ? 'CircleX' : complete ? 'Clock' : 'Info'}
      >
        {message}
      </HelperText>
      {onResend && (
        <Button size="small" appearance="link" disabled={native.disabled} onClick={onResend}>
          {resendLabel}
        </Button>
      )}
    </div>
  );
}

export type Strength = 'neutral' | 'weak' | 'fair' | 'strong';
export type StrengthProps = {
  level: Strength;
  label: string;
  heading?: string;
  guidance?: readonly { text: string; met?: boolean }[];
};
export function PasswordStrength({ level, label, heading, guidance }: StrengthProps) {
  const count = { neutral: 0, weak: 1, fair: 2, strong: 3 }[level];
  return (
    <div className="sf-strength" data-level={level}>
      <span role="status" className="ss-type-label-default">
        {label}
      </span>
      <div className="sf-bands" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} data-lit={n <= count} />
        ))}
      </div>
      {guidance && (
        <div className="sf-guidance">
          {heading && <p className="ss-type-label-small">{heading}</p>}
          {guidance.map(({ text, met }) => (
            <HelperText
              key={text}
              tone={met ? 'success' : 'neutral'}
              icon={met === undefined ? 'CircleHelp' : met ? 'CircleCheck' : 'CircleX'}
            >
              {text}
            </HelperText>
          ))}
        </div>
      )}
    </div>
  );
}
