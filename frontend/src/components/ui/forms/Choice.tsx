import { ui } from '../../../locales/ui';
import { useId, useLayoutEffect, useRef, type ComponentPropsWithRef } from 'react';
import { Icon } from '../../shared/brand/Icon';
import './forms.css';

export type ChoiceProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'children'> & {
  label: string;
};
type CheckboxProps = ChoiceProps & { indeterminate?: boolean };
function Choice({
  label,
  id,
  kind,
  indeterminate,
  ref,
  ...native
}: CheckboxProps & { kind: 'checkbox' | 'switch' | 'radio' }) {
  const generated = useId(),
    root = useRef<HTMLLabelElement>(null);
  useLayoutEffect(() => {
    const input = root.current?.querySelector('input');
    if (input && indeterminate !== undefined) input.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label
      ref={root}
      className="sf-choice ss-type-label-default"
      data-kind={kind}
      htmlFor={id ?? generated}
    >
      <input
        {...native}
        ref={ref}
        id={id ?? generated}
        type={kind === 'radio' ? 'radio' : 'checkbox'}
        role={kind === 'switch' ? 'switch' : undefined}
        className={'sr-only ' + (native.className ?? '')}
      />
      <span aria-hidden="true">{kind === 'checkbox' && <Icon name="Check" size={16} />}</span>
      <span>{ui(label)}</span>
    </label>
  );
}
export function Checkbox(props: CheckboxProps) {
  return <Choice {...props} kind="checkbox" />;
}
export function Radio(props: ChoiceProps) {
  return <Choice {...props} kind="radio" />;
}
export function Switch(props: ChoiceProps) {
  return <Choice {...props} kind="switch" />;
}
