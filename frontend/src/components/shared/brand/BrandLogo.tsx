import { logos } from './artwork';

export type LogoVariant = keyof typeof logos;
type BrandLogoProps = {
  variant: LogoVariant;
  height?: number;
  decorative?: boolean;
  label?: string;
};

export function BrandLogo({ variant, height, decorative = false, label }: BrandLogoProps) {
  const name = variant === 'with-tagline' ? 'ScamShield. Think before you click.' : 'ScamShield';
  return (
    <img
      src={logos[variant]}
      alt={decorative ? '' : label?.trim() || name}
      style={{ height, width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
    />
  );
}
