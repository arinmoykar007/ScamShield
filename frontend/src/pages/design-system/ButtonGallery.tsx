import { useState } from 'react';
import { Button, IconButton, type ButtonAppearance } from '../../components/ui/buttons';
import { iconAppearances, sizes } from '../../components/ui/buttons/types';
import './button-gallery.css';

const states = ['Default', 'Hover', 'Pressed', 'Focus', 'Disabled', 'Loading'] as const;
const labels = {
  primary: 'Primary',
  secondary: 'Secondary',
  outline: 'Outline',
  ghost: 'Ghost',
  destructive: 'Destructive',
  destructiveOutline: 'Destructive outline',
  link: 'Link',
  inverse: 'Inverse',
} satisfies Record<ButtonAppearance, string>;
const examples = {
  en: 'Continue to review the details of this message',
  hi: 'इस संदेश का विवरण देखने के लिए आगे बढ़ें',
  bn: 'এই বার্তার বিবরণ দেখতে এগিয়ে যান',
};

function Examples() {
  const [loading, setLoading] = useState(false);
  const [activations, setActivations] = useState(0);
  const activate = () => setActivations((n) => n + 1);
  return (
    <section className="button-demo">
      <div className="toolbar">
        <h2 className="ss-type-heading-h2">Buttons</h2>
        <output className="ss-type-body-small text-ss-text-secondary">
          Activations: {activations}
        </output>
      </div>
      <div className="demo-actions">
        <Button onClick={activate} trailingIcon="ChevronRight" loading={loading}>
          Continue
        </Button>
        <Button appearance="outline" leadingIcon="Search" loading={loading} onClick={activate}>
          Search
        </Button>
        <IconButton
          aria-label="Copy"
          icon="Copy"
          appearance="secondary"
          loading={loading}
          onClick={activate}
        />
        <Button appearance="link" aria-pressed={loading} onClick={() => setLoading((v) => !v)}>
          {loading ? 'Stop loading' : 'Show loading'}
        </Button>
      </div>
      <div className="demo-languages">
        {Object.entries(examples).map(([lang, text]) => (
          <Button key={lang} lang={lang} appearance="secondary" fullWidth onClick={activate}>
            {text}
          </Button>
        ))}
      </div>
    </section>
  );
}

function Matrix({ iconOnly }: { iconOnly: boolean }) {
  const variants = iconOnly ? iconAppearances : (Object.keys(labels) as ButtonAppearance[]);
  return (
    <section className="button-matrix" data-kind={iconOnly ? 'IconOnly' : 'Standard'}>
      <h2 className="ss-type-heading-h2">
        {iconOnly ? 'Icon only' : 'Standard'}{' '}
        <span className="ss-type-label-default text-ss-text-secondary">
          {variants.length * sizes.length * states.length} variants
        </span>
      </h2>
      {variants.map((appearance) => (
        <section
          key={appearance}
          data-appearance={appearance}
          className={
            appearance === 'inverse'
              ? 'bg-ss-brand-navy text-ss-text-inverse'
              : 'bg-ss-surface-subtle'
          }
        >
          <div className="button-row ss-type-label-small">
            <h3 className="ss-type-label-default">{labels[appearance]}</h3>
            {states.map((state) => (
              <span key={state}>{state}</span>
            ))}
          </div>
          {sizes.map((size) => (
            <div key={size} data-size={size} className="button-row">
              <span className="capitalize ss-type-body-small">{size}</span>
              {states.map((state) => {
                const props = {
                  size,
                  disabled: state === 'Disabled',
                  loading: state === 'Loading',
                };
                return (
                  <div key={state} data-preview={state} inert>
                    {iconOnly && appearance !== 'link' && appearance !== 'destructiveOutline' ? (
                      <IconButton
                        {...props}
                        appearance={appearance}
                        icon="Search"
                        aria-label="Search"
                      />
                    ) : (
                      <Button {...props} appearance={appearance}>
                        Continue
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </section>
      ))}
    </section>
  );
}

export function ButtonGallery() {
  return (
    <div className="button-gallery">
      <Examples />
      <Matrix iconOnly={false} />
      <Matrix iconOnly />
    </div>
  );
}
