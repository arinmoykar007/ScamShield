import { useState } from 'react';
import { logos, illustrations } from '../../components/shared/brand/artwork';
import { icons } from '../../components/shared/brand/icons';
import { BrandLogo } from '../../components/shared/brand/BrandLogo';
import { Illustration } from '../../components/shared/brand/Illustration';
import { Icon, type IconSize } from '../../components/shared/brand/Icon';
import './assets.css';

function names<T extends object>(collection: T) {
  return Object.keys(collection) as Array<keyof T & string>;
}
function caption(name: string) {
  return name
    .replaceAll('-', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace('URLAnalysis', 'URL Analysis');
}
const sizes = [16, 20, 24, 32] as const;
const tones: Record<string, string> = {
  ShieldCheck: 'text-ss-risk-low-text',
  CircleCheck: 'text-ss-risk-low-text',
  TriangleAlert: 'text-ss-risk-moderate-text',
  ShieldAlert: 'text-ss-risk-high-text',
  OctagonAlert: 'text-ss-risk-critical-text',
  CircleX: 'text-ss-risk-high-text',
  Info: 'text-ss-feedback-information-text',
};

export function AssetGallery() {
  const [size, setSize] = useState<IconSize>(20);
  return (
    <div className="asset-gallery">
      <section>
        <h2 className="ss-type-heading-h2">Logos and symbol</h2>
        <div className="logo-grid">
          {names(logos).map((variant) => {
            const dark = variant === 'horizontal-dark' || variant === 'monochrome-white';
            return (
              <figure
                key={variant}
                data-asset={variant}
                className={
                  dark
                    ? 'bg-ss-brand-navy text-ss-text-inverse'
                    : 'bg-ss-background-workspace text-ss-text-secondary'
                }
              >
                <figcaption className="capitalize ss-type-label-default">
                  {variant === 'symbol' ? 'Brand symbol' : caption(variant)}
                </figcaption>
                <BrandLogo variant={variant} />
              </figure>
            );
          })}
        </div>
      </section>
      <section>
        <div className="toolbar">
          <h2 className="ss-type-heading-h2">Icons</h2>
          <div role="group" aria-label="Icon size" className="switch">
            {sizes.map((n) => (
              <button
                type="button"
                key={n}
                className="ss-type-button-default"
                aria-pressed={size === n}
                onClick={() => setSize(n)}
              >
                {n} px
              </button>
            ))}
          </div>
        </div>
        <ul className="icon-grid">
          {names(icons).map((name) => (
            <li data-asset={name} key={name} className="ss-type-body-small">
              <span className={tones[name] ?? 'text-ss-brand-primary'}>
                <Icon name={name} size={size} />
              </span>
              {caption(name)}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="ss-type-heading-h2">Illustrations</h2>
        <div className="illustration-grid">
          {names(illustrations).map((name) => (
            <figure key={name} data-asset={name}>
              <Illustration name={name} alt="" />
              <figcaption className="ss-type-label-default">{caption(name)}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
