import { ui } from '../../../locales/ui';
import { useState, type ComponentPropsWithRef } from 'react';
import { twMerge } from 'tailwind-merge';
import { clsx } from 'clsx';
import { useField } from './useField';
import { Field, type FieldProps } from './Field';
import { Icon } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import { IconButton } from '../buttons';

type InputProps = FieldProps & Omit<ComponentPropsWithRef<'input'>, 'size' | 'type'>;
export type TextFieldProps = InputProps & {
  size?: 'small' | 'default' | 'large';
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  type?: 'text' | 'email' | 'tel' | 'number';
};
type Props = Omit<TextFieldProps, 'type'> & {
  type?: TextFieldProps['type'] | 'password' | 'search' | 'url' | 'date';
  defaultVisible?: boolean;
  onSearchValue?: (value: string) => void;
  invalidMessage?: string;
};

function Input(props: Props) {
  const {
    label,
    optional,
    help,
    description,
    error,
    success,
    leadingIcon,
    trailingIcon,
    size = 'default',
    className,
    type = 'text',
    defaultVisible = false,
    onSearchValue,
    invalidMessage = 'Enter a complete HTTP or HTTPS URL.',
    onChange,
    onBlur,
    onKeyDown,
    onInvalid,
    ...native
  } = props;
  const [visible, setVisible] = useState(defaultVisible);
  const [hasText, setHasText] = useState(Boolean(native.defaultValue));
  const [invalid, setInvalid] = useState(false);
  const password = type === 'password',
    search = type === 'search',
    date = type === 'date';
  const filled = native.value === undefined ? hasText : Boolean(native.value);
  const action = password || (search && filled && !native.readOnly);
  const field = {
    ...props,
    label,
    optional,
    help,
    description,
    success,
    error: error ?? (type === 'url' && invalid ? invalidMessage : undefined),
  };
  const binding = useField(field);
  return (
    <Field field={field} controlId={binding.id} compact={date}>
      <div
        className={clsx('sf-control', action || search ? 'sf-action' : null, date && 'sf-date')}
        data-size={size}
        data-empty={date ? !filled : undefined}
      >
        {leadingIcon && <Icon name={leadingIcon} size={20} />}
        <input
          {...native}
          placeholder={native.placeholder ? ui(native.placeholder) : undefined}
          {...binding}
          type={password && visible ? 'text' : type}
          aria-invalid={binding['aria-invalid'] ?? native['aria-invalid']}
          className={twMerge(
            size === 'large' ? 'ss-type-body-default' : 'ss-type-body-small',
            className,
          )}
          onInvalid={(e) => {
            if (type === 'url') setInvalid(true);
            onInvalid?.(e);
          }}
          onBlur={(e) => {
            if (type === 'url') setInvalid(!e.currentTarget.validity.valid);
            onBlur?.(e);
          }}
          onChange={(e) => {
            if (search || date) setHasText(Boolean(e.currentTarget.value));
            if (invalid) setInvalid(!e.currentTarget.validity.valid);
            onChange?.(e);
          }}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (search && e.key === 'Enter' && !e.defaultPrevented && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSearchValue?.(e.currentTarget.value);
            }
          }}
        />
        {date && <Icon name="Calendar" />}
        {trailingIcon && <Icon name={trailingIcon} />}
        {action && (
          <IconButton
            appearance="ghost"
            size="small"
            disabled={native.disabled}
            aria-label={password ? (visible ? 'Hide password' : 'Show password') : 'Clear search'}
            icon={password ? (visible ? 'EyeOff' : 'Eye') : 'X'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              const input = e.currentTarget.parentElement?.querySelector('input');
              if (!input) return;
              if (password) setVisible(!visible);
              else {
                // Dispatch a native edit so controlled inputs and registered form handlers agree.
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
                  input,
                  '',
                );
                input.dispatchEvent(new Event('input', { bubbles: true }));
                onSearchValue?.('');
              }
              input.focus();
            }}
          />
        )}
      </div>
    </Field>
  );
}

export function TextField(props: TextFieldProps) {
  return <Input {...props} />;
}
export function PasswordField(props: InputProps & { defaultVisible?: boolean }) {
  return <Input autoComplete="current-password" {...props} type="password" leadingIcon="Lock" />;
}
export function SearchField(props: InputProps & { onSearchValue?: (value: string) => void }) {
  return <Input {...props} type="search" leadingIcon="Search" />;
}
export function URLField(props: InputProps & { invalidMessage?: string }) {
  return <Input {...props} type="url" pattern="[Hh][Tt][Tt][Pp][Ss]?://.+" leadingIcon="Link" />;
}
export function DateField(props: InputProps) {
  return <Input {...props} type="date" />;
}

export type TextAreaProps = FieldProps &
  ComponentPropsWithRef<'textarea'> & {
    size?: 'compact' | 'default' | 'large';
    showCount?: boolean;
  };
export function TextArea(props: TextAreaProps) {
  const {
    label,
    optional,
    help,
    description,
    error,
    success,
    size = 'default',
    className,
    showCount = !!props.maxLength,
    onChange,
    ...native
  } = props;
  const [count, setCount] = useState(String(native.defaultValue ?? '').length);
  const length = native.value === undefined ? count : String(native.value).length;
  const counter = showCount
    ? String(length) + (native.maxLength ? ' / ' + native.maxLength.toLocaleString('en-US') : '')
    : undefined;
  const binding = useField(props, counter);
  return (
    <Field
      field={{ ...native, label, optional, help, description, error, success }}
      controlId={binding.id}
      counter={counter}
      keepGuidance
    >
      <div className="sf-control sf-area" data-size={size}>
        <textarea
          {...native}
          placeholder={native.placeholder ? ui(native.placeholder) : undefined}
          {...binding}
          aria-invalid={binding['aria-invalid'] ?? native['aria-invalid']}
          className={twMerge('ss-type-body-small', className)}
          onChange={(e) => {
            setCount(e.currentTarget.value.length);
            onChange?.(e);
          }}
        />
      </div>
    </Field>
  );
}
