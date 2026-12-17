import { ui } from '../../../locales/ui';
import { useId, type ReactNode } from 'react';
import { Icon } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import './forms.css';

export type Tone = 'neutral' | 'information' | 'error' | 'success' | 'warning';
const symbols: Record<Tone, IconName> = {
  neutral: 'Info',
  information: 'Info',
  error: 'CircleX',
  success: 'CircleCheck',
  warning: 'TriangleAlert',
};
export type LabelProps = {
  label: string;
  required?: boolean;
  optional?: string;
  help?: string;
  disabled?: boolean;
};
export type FieldProps = LabelProps & {
  id?: string;
  description?: string;
  error?: string;
  success?: string;
  'aria-describedby'?: string;
  lang?: string;
};
export function FieldLabel({
  label,
  htmlFor,
  required,
  optional,
  help,
  disabled,
}: LabelProps & { htmlFor: string }) {
  const hint = useId();
  return (
    <div className="sf-label ss-type-label-default" data-disabled={disabled}>
      <label htmlFor={htmlFor}>
        {ui(label)}
        {required && (
          <span aria-hidden="true" className="text-ss-risk-high-text">
            {' '}
            *
          </span>
        )}
      </label>
      {!required && optional && (
        <span className="ss-type-caption-default text-ss-text-secondary">{ui(optional)}</span>
      )}
      {help && (
        <details>
          <summary aria-label={ui('Help') + ' · ' + ui(label)} aria-controls={hint}>
            <Icon name="CircleHelp" size={16} />
          </summary>
          <span id={hint} className="ss-type-caption-default">
            {ui(help)}
          </span>
        </details>
      )}
    </div>
  );
}
export function HelperText({
  tone = 'neutral',
  children,
  icon = symbols[tone],
  id,
}: {
  tone?: Tone;
  children: ReactNode;
  icon?: IconName | false;
  id?: string;
}) {
  return (
    <div id={id} className="sf-helper ss-type-caption-default" data-tone={tone}>
      {icon && <Icon name={icon} size={16} />}
      <span>{typeof children === 'string' ? ui(children) : children}</span>
    </div>
  );
}

export function Field({
  children,
  field,
  controlId,
  counter,
  compact = false,
  keepGuidance = false,
}: {
  children: ReactNode;
  field: FieldProps;
  controlId: string;
  counter?: string;
  compact?: boolean;
  keepGuidance?: boolean;
}) {
  const { label, required, optional, help, disabled, error, success, description } = field;
  const tone = error !== undefined ? 'error' : success ? 'success' : 'neutral';
  const message = error ?? success ?? description;
  return (
    <div className="sf-field" lang={field.lang} data-tone={tone} data-disabled={disabled}>
      <FieldLabel {...{ label, required, optional, help, disabled }} htmlFor={controlId} />
      {children}
      {(message || counter) && (
        <div className="sf-feedback" id={controlId + '-feedback'} aria-live="polite">
          <div className="sf-between">
            {message &&
              (compact ? (
                <HelperText tone={tone} icon={tone === 'neutral' ? false : undefined}>
                  {ui(message)}
                </HelperText>
              ) : (
                <span className="sf-message ss-type-body-small">
                  {tone !== 'neutral' && <Icon name={symbols[tone]} size={16} />}
                  {ui(message)}
                </span>
              ))}
            {counter && <span className="ss-type-label-small sf-counter">{counter}</span>}
          </div>
          {keepGuidance && tone !== 'neutral' && description && (
            <p className="ss-type-body-small">{ui(description)}</p>
          )}
        </div>
      )}
    </div>
  );
}
