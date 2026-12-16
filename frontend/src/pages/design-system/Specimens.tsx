import { Grid } from '../../components/ui/layout/Layout';
import { useState } from 'react';
import { dimensions, layout, recipes, value } from './inventory';

export function Typography() {
  return (
    <>
      <h2 className="ss-type-heading-h2">Typography</h2>
      {recipes.map((recipe) => {
        const key = recipe.slice(3);
        const lang = key.includes('hindi') ? 'hi' : key.includes('bengali') ? 'bn' : 'en';
        const sample =
          lang === 'hi'
            ? 'सुरक्षित रहें। किसी अनजान लिंक पर क्लिक करने से पहले उसके स्रोत की जाँच करें। अपनी निजी जानकारी किसी के साथ साझा न करें।'
            : lang === 'bn'
              ? 'নিরাপদ থাকুন। অচেনা লিঙ্কে ক্লিক করার আগে তার উৎস যাচাই করুন। নিজের ব্যক্তিগত তথ্য কারও সঙ্গে শেয়ার করবেন না।'
              : key.endsWith('metric')
                ? '12,480'
                : 'Stay safe online';
        return (
          <div key={key} className="entry">
            <div>
              <h3 className="ss-type-button-default capitalize">
                {key.slice(5).replaceAll('-', ' ')}
              </h3>
              <p className="ss-type-body-small text-ss-text-secondary">
                {value(key + '-family').replace(/['"]/g, '')} · {value(key + '-weight')} ·{' '}
                {value(key + '-size')} / {value(key + '-line-height')} · {value(key + '-tracking')}
              </p>
            </div>
            <p lang={lang} className={recipe + ' text-ss-text-primary'}>
              {sample}
            </p>
          </div>
        );
      })}
    </>
  );
}

export function Measurements({ isLayout = false }: { isLayout?: boolean }) {
  return (
    <>
      <h2 className="ss-type-heading-h2">{isLayout ? 'Layout measurements' : 'Dimensions'}</h2>
      {(isLayout ? layout : dimensions).map((name) => {
        const size = 'var(--ss-' + name + ')';
        const preview = name.startsWith('radius')
          ? { borderRadius: size }
          : name.startsWith('size-border')
            ? { borderWidth: size, background: 'transparent' }
            : name.startsWith('size-textarea')
              ? { height: size }
              : name.includes('avatar') || name.includes('icon')
                ? { width: size, height: size }
                : name.startsWith('size-control') || name.endsWith('item-height')
                  ? { height: size }
                  : { width: size };
        return (
          <div key={name} className="entry">
            <h3 className="ss-type-label-default capitalize">
              {name.replace(/^layout-/, '').replaceAll('-', ' ')}{' '}
              <span className="text-ss-text-secondary">{value(name)}</span>
            </h3>
            {name === 'layout-grid-columns' ? (
              <span>Columns</span>
            ) : (
              <div className="measure" style={preview} title={'--ss-' + name} />
            )}
          </div>
        );
      })}
    </>
  );
}

export function GridSpecimen() {
  const [compact, setCompact] = useState(false);
  return (
    <div
      className="specimen"
      style={{
        gridTemplateColumns:
          'var(--ss-layout-sidebar-' +
          (compact ? 'collapsed' : 'expanded') +
          '-width) minmax(0,1fr)',
      }}
    >
      <div className="bg-ss-background-sidebar text-ss-text-inverse flex items-center justify-center">
        <button
          className="ss-type-button-small focus-visible:outline-ss-navigation-focus-on-dark"
          onClick={() => setCompact(!compact)}
          aria-expanded={!compact}
        >
          {compact ? 'Expand' : 'Collapse sidebar'}
        </button>
      </div>
      <div className="workspace">
        <Grid>
          {Array.from({ length: Number(value('layout-grid-columns')) }, (_, i) => (
            <span key={i} className="bg-ss-action-selected-background ss-type-label-default">
              {i + 1}
            </span>
          ))}
        </Grid>
      </div>
    </div>
  );
}
