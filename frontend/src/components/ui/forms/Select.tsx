import { languageNames } from '../../../locales/languages';
import { ui } from '../../../locales/ui';
import {
  useState,
  useId,
  useRef,
  useLayoutEffect,
  useEffect,
  type ComponentPropsWithRef,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../shared/brand/Icon';
import type { IconName } from '../../shared/brand/icons';
import { useField } from './useField';
import { Field, type FieldProps } from './Field';

export type Option = {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: IconName;
  lang?: 'hi' | 'bn' | 'en';
};
function OptionText({ label, lang }: Option) {
  const [script, ...rest] = label.split(' — ');
  return (
    <span className="sf-option-text ss-type-body-small">
      <span lang={lang}>{script}</span>
      {rest.length > 0 && ' — ' + rest.join(' — ')}
    </span>
  );
}
type OptionProps = Option & {
  selected?: boolean;
  active?: boolean;
  id?: string;
  onSelect?: () => void;
};
export function SelectOption({ selected, active, id, onSelect, ...option }: OptionProps) {
  return (
    <div
      role="option"
      id={id}
      aria-selected={!!selected}
      aria-disabled={option.disabled}
      data-active={active}
      className="sf-option"
      onMouseDown={(e) => e.preventDefault()}
      onClick={option.disabled ? undefined : onSelect}
    >
      {option.icon && <Icon name={option.icon} size={16} />}
      <OptionText {...option} />
      {selected && <Icon name="Check" size={16} />}
    </div>
  );
}

export type SelectProps = FieldProps &
  Omit<
    ComponentPropsWithRef<'select'>,
    'multiple' | 'size' | 'children' | 'value' | 'defaultValue'
  > & {
    options: readonly Option[];
    placeholder?: string;
    leadingIcon?: IconName;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
  };
export function Select(props: SelectProps) {
  const {
    options: sourceOptions,
    placeholder = 'Select',
    leadingIcon,
    defaultValue = '',
    value,
    onValueChange,
    onChange,
    onBlur,
    onInvalid,
    ref,
    label,
    help,
    description,
    success,
    error,
    optional,
    className,
    ...native
  } = props;
  const options = sourceOptions.map((o) => (o.lang ? o : { ...o, label: ui(o.label) }));
  const field = { ...native, label, help, description, success, error, optional };
  const binding = useField(field);
  const list = useId(),
    trigger = useRef<HTMLButtonElement>(null),
    menu = useRef<HTMLDivElement>(null);
  const [local, setLocal] = useState(defaultValue);
  const current = value ?? local;
  const selected = options.find((o) => o.value === current);
  const [active, setActive] = useState(-1);
  const open = active >= 0 && active < options.length && !native.disabled;
  const [position, setPosition] = useState<CSSProperties>({});
  const buffer = useRef({ text: '', at: 0 });
  const enabled = options.map((_, i) => i).filter((i) => !options[i].disabled);
  const start = selected && !selected.disabled ? options.indexOf(selected) : (enabled[0] ?? -1);
  function choose(index: number) {
    const item = options[index],
      el = trigger.current?.nextElementSibling;
    if (!item || item.disabled || !(el instanceof HTMLSelectElement)) return;
    el.value = item.value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    setActive(-1);
    trigger.current?.focus();
  }
  useLayoutEffect(() => {
    const button = trigger.current,
      popup = menu.current;
    if (!open || !button || !popup) return;
    function place() {
      const r = button!.getBoundingClientRect(),
        below = window.innerHeight - r.bottom - 4,
        above = r.top - 4;
      if (r.bottom < 0 || r.top > window.innerHeight) {
        setActive(-1);
        return;
      }
      const flip = below < popup!.scrollHeight + 2 && above > below;
      const width = Math.min(document.documentElement.clientWidth, r.width);
      setPosition({
        width,
        left: Math.max(0, Math.min(r.left, document.documentElement.clientWidth - width)),
        maxHeight: Math.max(0, flip ? above : below),
        ...(flip ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
      });
    }
    function outside(e: Event) {
      if (e.target instanceof Node && !button!.contains(e.target) && !popup!.contains(e.target))
        setActive(-1);
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  useEffect(() => {
    if (open) menu.current?.children[active]?.scrollIntoView?.({ block: 'nearest' });
  }, [active, open]);
  useEffect(() => {
    const form = trigger.current?.form;
    function reset() {
      setLocal(defaultValue);
      setActive(-1);
    }
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [defaultValue]);
  function key(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'Tab') {
      setActive(-1);
      return;
    }
    if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        setActive(-1);
      }
      return;
    }
    if (!enabled.length) return;
    if (e.key.length !== 1 || e.key === ' ') buffer.current.text = '';
    const at = enabled.indexOf(active);
    switch (e.key) {
      case ' ':
      case 'Enter':
        if (open) choose(active);
        else setActive(start);
        break;
      case 'Home':
        setActive(enabled[0]);
        break;
      case 'End':
        setActive(enabled[enabled.length - 1]);
        break;
      case 'ArrowDown':
        setActive(open ? enabled[Math.min(at + 1, enabled.length - 1)] : start);
        break;
      case 'ArrowUp':
        setActive(
          open ? enabled[Math.max(at - 1, 0)] : selected ? start : enabled[enabled.length - 1],
        );
        break;
      default: {
        if (e.key.length !== 1 || e.ctrlKey || e.altKey || e.metaKey) return;
        const now = Date.now(),
          char = e.key.toLowerCase(),
          prefix = (now - buffer.current.at < 600 ? buffer.current.text : '') + char;
        buffer.current = { text: prefix, at: now };
        const match = enabled.find((i) =>
          options[i].label
            .toLowerCase()
            .split(' — ')
            .some((s) => s.startsWith(prefix)),
        );
        if (match !== undefined) setActive(match);
      }
    }
    e.preventDefault();
  }
  return (
    <Field field={field} controlId={binding.id}>
      <button
        {...binding}
        ref={trigger}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? list : undefined}
        aria-required={native.required}
        aria-invalid={binding['aria-invalid'] ?? native['aria-invalid']}
        aria-activedescendant={open ? list + '-' + active : undefined}
        disabled={native.disabled}
        form={native.form}
        className={'sf-control sf-trigger ' + (className ?? '')}
        data-empty={!selected}
        onClick={() => setActive(open ? -1 : start)}
        onKeyDown={key}
        onBlur={() => {
          const el = trigger.current?.nextElementSibling;
          if (el instanceof HTMLSelectElement)
            el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        }}
      >
        {leadingIcon && <Icon name={leadingIcon} />}
        {selected ? (
          <OptionText {...selected} />
        ) : (
          <span className="ss-type-body-small">{ui(placeholder)}</span>
        )}
        <Icon name="ChevronDown" />
      </button>
      <select
        {...native}
        id={binding.id + '-native'}
        ref={ref}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        value={current}
        onFocus={() => trigger.current?.focus()}
        onBlur={onBlur}
        onInvalid={(e) => {
          onInvalid?.(e);
          trigger.current?.focus();
        }}
        onChange={(e) => {
          const next = e.currentTarget.value;
          setLocal(next);
          onChange?.(e);
          onValueChange?.(next);
        }}
      >
        <option value="">{ui(placeholder)}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      {open &&
        createPortal(
          <div
            id={list}
            ref={menu}
            role="listbox"
            aria-label={ui(label)}
            className="sf-menu sf-popup"
            style={position}
          >
            {options.map((o, i) => (
              <SelectOption
                {...o}
                key={o.value}
                id={list + '-' + i}
                selected={o.value === current}
                active={i === active}
                onSelect={() => choose(i)}
              />
            ))}
          </div>,
          document.body,
        )}
    </Field>
  );
}
export function LanguageSelect(
  props: Omit<SelectProps, 'options' | 'label' | 'leadingIcon'> & { label?: string },
) {
  return (
    <Select
      label="Language"
      defaultValue="en"
      {...props}
      leadingIcon="Globe"
      options={[
        { value: 'en', label: languageNames.en, lang: 'en' },
        { value: 'hi', label: 'हिन्दी — ' + languageNames.hi, lang: 'hi' },
        { value: 'bn', label: 'বাংলা — ' + languageNames.bn, lang: 'bn' },
      ]}
    />
  );
}
