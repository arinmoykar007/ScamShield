import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { IconName } from '../../shared/brand/icons';

export const iconAppearances = [
  'primary',
  'secondary',
  'outline',
  'ghost',
  'destructive',
  'inverse',
] as const;
export const appearances = [...iconAppearances, 'destructiveOutline', 'link'] as const;
export const sizes = ['small', 'default', 'large'] as const;
export type ButtonSize = (typeof sizes)[number];
export type ButtonAppearance = (typeof appearances)[number];
export type IconButtonAppearance = (typeof iconAppearances)[number];

type NativeProps = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'dangerouslySetInnerHTML' | 'aria-busy'
> & {
  size?: ButtonSize;
  loading?: boolean;
};
export type ButtonProps = NativeProps & {
  appearance?: ButtonAppearance;
  children: ReactNode;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  fullWidth?: boolean;
};
export type IconButtonProps = NativeProps & {
  appearance?: IconButtonAppearance;
  icon: IconName;
  'aria-label': string;
};
