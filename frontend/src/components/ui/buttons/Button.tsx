import { ui } from '../../../locales/ui';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Icon } from '../../shared/brand/Icon';
import type { ButtonProps, IconButtonProps } from './types';
import './buttons.css';

const metrics = {
  small: { icon: 16, recipe: 'ss-type-button-small' },
  default: { icon: 20, recipe: 'ss-type-button-default' },
  large: { icon: 24, recipe: 'ss-type-button-large' },
} as const;

// React 19 passes the native ref through props.
function Control({
  type = 'button',
  size = 'default',
  appearance = 'primary',
  loading = false,
  disabled = false,
  className,
  onClick,
  fullWidth,
  leadingIcon,
  trailingIcon,
  children,
  icon,
  ...native
}: ButtonProps & { icon?: IconButtonProps['icon'] }) {
  const metric = metrics[size];
  const first = loading ? 'LoaderCircle' : (icon ?? leadingIcon);
  const blocked = disabled || loading;
  return (
    <button
      {...native}
      aria-label={native['aria-label'] ? ui(native['aria-label']) : undefined}
      type={type}
      disabled={blocked}
      aria-busy={loading || undefined}
      onClick={blocked ? undefined : onClick}
      className={twMerge(
        clsx(
          'ss-button',
          metric.recipe,
          'ss-button-' + size,
          'ss-button-' + appearance,
          icon && 'ss-button-square',
          fullWidth && 'w-full',
          className,
        ),
      )}
    >
      {first && <Icon name={first} size={metric.icon} />}
      {!icon && <span>{typeof children === 'string' ? ui(children) : children}</span>}
      {!loading && trailingIcon && <Icon name={trailingIcon} size={metric.icon} />}
    </button>
  );
}

export function Button(props: ButtonProps) {
  return <Control {...props} />;
}

export function IconButton(props: IconButtonProps) {
  if (!props['aria-label']?.trim()) throw new Error('IconButton requires a non-empty aria-label');
  return <Control {...props}>{null}</Control>;
}
