import { lazy, Suspense, useState } from 'react';
import { NavigationGallery } from './NavigationGallery';
import { CardGallery } from './CardGallery';
import { FlaskConical, Palette, Type, Ruler, Columns3 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { dimensions, layout, primitives, recipes, semantics, value } from './inventory';
import { Measurements, Typography, GridSpecimen } from './Specimens';
import { BrandLogo } from '../../components/shared/brand/BrandLogo';
import { Icon } from '../../components/shared/brand/Icon';
import { AssetGallery } from './AssetGallery';
import { ButtonGallery } from './ButtonGallery';
import { FormGallery } from './FormGallery';
import './foundation.css';

const sections = [
  ['Colours', Palette, primitives.length + semantics.length],
  ['Typography', Type, recipes.length],
  ['Dimensions', Ruler, dimensions.length],
  ['Layout', Columns3, layout.length],
] as const;

function Blueprint() {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 240" className="blueprint">
      <defs>
        <pattern id="mesh" width="80" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 0 80 40 M80 0 0 40" stroke="var(--ss-color-border-dark)" fill="none" />
        </pattern>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".35" stopColor="white" />
          <stop offset=".8" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="guide">
          <rect width="480" height="240" fill="url(#fade)" />
        </mask>
        <path
          id="plate"
          d="M-110 0 Q-120 -5 -110 -10 L-10 -60 Q0 -65 10 -60 L110 -10 Q120 -5 110 0 L10 50 Q0 55 -10 50Z"
        />
      </defs>
      <rect width="480" height="240" fill="url(#mesh)" mask="url(#guide)" />
      <g transform="translate(260 90)" stroke="var(--ss-color-brand-light)" fill="none">
        <path d="M-200 -10 0 90 200 -10 M-160 90 0 10 160 90 M0 -80V140" strokeDasharray="4 5" />
        <use href="#plate" y="64" fill="var(--ss-color-blue-800)" />
        <use href="#plate" y="32" fill="var(--ss-color-brand-primary)" />
        <use href="#plate" fill="var(--ss-color-brand-light)" stroke="var(--ss-color-blue-100)" />
        <g transform="translate(0 -5) scale(1 .5) rotate(45)" stroke="var(--ss-color-blue-100)">
          <rect
            x="-68"
            y="-68"
            width="136"
            height="136"
            rx="8"
            fill="var(--ss-color-brand-accent)"
          />
          <path d="M-22 -68V68 M22 -68V68 M-68 -22H68 M-68 22H68" />
          <rect x="-22" y="-22" width="44" height="44" fill="var(--ss-color-blue-100)" />
        </g>
        {[
          [-160, 10],
          [160, 10],
          [-120, 70],
          [120, 70],
          [0, 130],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3" fill="currentColor" />
        ))}
      </g>
    </svg>
  );
}

const copyStyle = twMerge(
  clsx(
    'ss-type-button-default inline-flex items-center gap-[var(--ss-space-8)] text-ss-text-inverse bg-ss-action-primary-default',
    'rounded-[var(--ss-radius-full)] p-[var(--ss-space-16)] border-[length:var(--ss-size-border-standard)] border-ss-action-primary-default',
    'hover:bg-ss-action-primary-hover active:bg-ss-action-primary-pressed focus-visible:outline-ss-border-focus',
    'rounded-[var(--ss-radius-default)] p-[var(--ss-space-8)] px-[var(--ss-space-16)]',
  ),
);

function Colours() {
  const [semantic, setSemantic] = useState(false);
  const [notice, setNotice] = useState('');
  const tokens = semantic ? semantics : primitives;
  const groups: Record<string, string[]> = {};
  for (const name of tokens) {
    const group = name.split('-')[1];
    groups[group] ??= [];
    groups[group].push(name);
  }
  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(label + ' copied');
    } catch {
      setNotice('Clipboard unavailable. Select a value to copy manually.');
    }
  }
  return (
    <>
      <div className="toolbar">
        <div className="flex items-center gap-[var(--ss-space-24)]">
          <h2 className="ss-type-heading-h2">Colour palette</h2>
          <div className="switch">
            {['Primitive', 'Semantic'].map((name, i) => (
              <button
                key={name}
                aria-pressed={semantic === Boolean(i)}
                className="ss-type-button-default"
                onClick={() => {
                  setSemantic(Boolean(i));
                  setNotice('');
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <button
          className={copyStyle}
          onClick={() =>
            copy(
              ':root {\n' +
                tokens.map((n) => '  --ss-' + n + ': ' + value(n) + ';').join('\n') +
                '\n}',
              'Palette',
            )
          }
        >
          <Icon name="Copy" size={16} />
          Copy CSS
        </button>
      </div>
      <div className="hint ss-type-body-small text-ss-text-secondary" role="status">
        {notice ? (
          <>
            {notice.endsWith('copied') && <Icon name="Check" size={16} />}
            {notice}
          </>
        ) : (
          'Select a swatch to copy its hex value.'
        )}
      </div>
      <div className={semantic ? '' : 'ramps'}>
        {Object.entries(groups).map(([group, names]) => (
          <section
            className="hues"
            key={group}
            style={semantic ? undefined : { gridColumn: 'span ' + names.length }}
          >
            <h3 className="ss-type-heading-h4 capitalize">{group}</h3>
            <div className={semantic ? 'swatches roles' : 'swatches'}>
              {names.map((n) => {
                const hex = value(n)
                  .toUpperCase()
                  .replace(/^#([0-9A-F])([0-9A-F])([0-9A-F])$/, '#$1$1$2$2$3$3');
                const label = n.slice(7 + group.length).replaceAll('-', ' ') || group;
                return (
                  <button
                    className="sample"
                    title={'--ss-' + n}
                    key={n}
                    onClick={() => copy(hex, hex)}
                  >
                    <span className="paint" style={{ backgroundColor: 'var(--ss-' + n + ')' }} />
                    <span className="ss-type-button-default capitalize">{label}</span>
                    <span className="ss-type-body-small text-ss-text-secondary">{hex}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

const LayoutGallery = lazy(() =>
  import('./LayoutGallery').then((m) => ({ default: m.LayoutGallery })),
);
const FeedbackGallery = lazy(() =>
  import('./FeedbackGallery').then((m) => ({ default: m.FeedbackGallery })),
);
const DataGallery = lazy(() =>
  import('./DataGallery').then((module) => ({ default: module.DataGallery })),
);
export default function Foundations() {
  const [active, setActive] = useState<string>('Colours');
  return (
    <main className="foundation">
      <header className="bg-ss-brand-navy text-ss-text-inverse">
        <div className="wrap mast">
          <Blueprint />
          <div className="flex items-center gap-[var(--ss-space-12)]">
            <BrandLogo variant="horizontal-dark" height={40} />
            <span className="text-ss-text-sidebar-secondary ss-type-body-small">
              / &nbsp; Design system
            </span>
            <span className="inline-flex items-center gap-[var(--ss-space-8)] text-ss-text-sidebar-secondary ss-type-label-small">
              <FlaskConical size={16} />
              Temporary preview
            </span>
          </div>
          <h1 className="ss-type-display-large">Design foundations</h1>
          <p className="ss-type-body-default text-ss-text-sidebar-secondary">
            Explore the {sections.reduce((sum, [, , count]) => sum + count, 0)} design tokens behind
            ScamShield.
          </p>
        </div>
      </header>
      <div className="bar">
        <div className="wrap toolbar">
          <div
            role="group"
            aria-label="Token collections"
            className="collections flex-wrap justify-between w-full"
          >
            {sections.map(([name, Icon, count]) => (
              <button
                key={name}
                className="ss-type-button-default"
                aria-pressed={active === name}
                onClick={() => setActive(name)}
              >
                <Icon size={18} />
                {name}
                <span className="ss-type-label-small">{count}</span>
              </button>
            ))}
            <button
              type="button"
              className="ss-type-button-default"
              aria-pressed={active === 'Feedback'}
              onClick={() => setActive('Feedback')}
            >
              <Icon name="Bell" size={16} />
              Feedback <span className="ss-type-label-small">35</span>
            </button>
            <button
              type="button"
              className="ss-type-button-default"
              aria-pressed={active === 'Data'}
              onClick={() => setActive('Data')}
            >
              <Icon name="ChartNoAxesColumn" size={16} />
              Data <span className="ss-type-label-small">32</span>
            </button>
            <button
              type="button"
              className="ss-type-button-default"
              aria-pressed={active === 'Navigation'}
              onClick={() => setActive('Navigation')}
            >
              <Icon name="Menu" size={16} />
              Navigation <span className="ss-type-label-small">106</span>
            </button>
            <button
              type="button"
              className="ss-type-button-default"
              aria-pressed={active === 'Cards'}
              onClick={() => setActive('Cards')}
            >
              <Icon name="Shield" size={16} />
              Cards <span className="ss-type-label-small">114</span>
            </button>
            <button
              type="button"
              className="ss-type-button-default"
              aria-pressed={active === 'Forms'}
              onClick={() => setActive('Forms')}
            >
              <Icon name="ListChecks" size={16} />
              Forms <span className="ss-type-label-small">144</span>
            </button>
            <button
              type="button"
              className="ss-type-button-default"
              aria-pressed={active === 'Buttons'}
              onClick={() => setActive('Buttons')}
            >
              <Icon name="Plus" size={16} />
              Buttons <span className="ss-type-label-small">252</span>
            </button>
            <button
              type="button"
              className="ss-type-button-default"
              aria-pressed={active === 'Assets'}
              onClick={() => setActive('Assets')}
            >
              <BrandLogo variant="symbol" height={20} decorative />
              Assets <span className="ss-type-label-small">88</span>
            </button>
          </div>
        </div>
      </div>
      <div className="wrap content">
        {active === 'Feedback' ? (
          <Suspense fallback={null}>
            <FeedbackGallery />
          </Suspense>
        ) : active === 'Data' ? (
          <Suspense fallback={<p role="status">Loading examples...</p>}>
            <DataGallery />
          </Suspense>
        ) : active === 'Navigation' ? (
          <NavigationGallery />
        ) : active === 'Cards' ? (
          <CardGallery />
        ) : active === 'Forms' ? (
          <FormGallery />
        ) : active === 'Buttons' ? (
          <ButtonGallery />
        ) : active === 'Assets' ? (
          <AssetGallery />
        ) : active === 'Colours' ? (
          <Colours />
        ) : active === 'Typography' ? (
          <Typography />
        ) : active === 'Dimensions' ? (
          <Measurements />
        ) : (
          <h2 className="ss-type-heading-h2">Layout & integration</h2>
        )}
      </div>
      {active === 'Layout' && (
        <>
          <Suspense fallback={<p role="status">Loading layout examples…</p>}>
            <LayoutGallery />
          </Suspense>
          <div className="wrap content">
            <h2 className="ss-type-heading-h2">Desktop grid</h2>
          </div>
          <GridSpecimen />
          <div className="wrap content">
            <Measurements isLayout />
          </div>
        </>
      )}
    </main>
  );
}
