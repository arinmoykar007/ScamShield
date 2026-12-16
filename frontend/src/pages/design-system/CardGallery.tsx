import { useState } from 'react';
import { cardGroups, type Specimen } from './cardInventory';
import { CardSpecimen } from './CardSpecimen';
import './card-gallery.css';

function Example({ item }: { item: Specimen }) {
  const [action, setAction] = useState('');
  return (
    <div data-specimen={item.node}>
      <p className="ss-type-label-small text-ss-text-secondary">
        {item.label}
        {'size' in item ? ' · ' + item.size : ''}
      </p>
      <div data-preview={item.label}>
        <CardSpecimen item={item} notify={setAction} />
      </div>
      {action && (
        <output className="ss-type-caption-default text-ss-text-secondary">
          Simulated action · {action}
        </output>
      )}
    </div>
  );
}
const related = [
  ['Card/SafetyAction', 'Card/SafetyPlan'],
  ['Card/LearningArticle', 'Card/Quiz', 'Card/AdminSummary'],
  ['Card/EmptyState', 'Card/ErrorState'],
];
const rows = cardGroups.flatMap((group) => {
  const row = related.find((names) => names.includes(group.family));
  if (!row) return [[group]];
  return row[0] === group.family ? [cardGroups.filter((g) => row.includes(g.family))] : [];
});
export function CardGallery() {
  return (
    <div className="ss-gallery">
      <section>
        <h2 className="ss-type-heading-h2">Cards &amp; risk indicators</h2>
        <p className="ss-type-body-small text-ss-text-secondary">
          114 examples · Fictional data and simulated actions. Scores illustrate presentation
          thresholds only. They do not predict fraud.
        </p>
      </section>
      {rows.map((group) => (
        <div key={group[0].family} className={group.length > 1 ? 'ss-related' : 'ss-families'}>
          {group.map(({ family, width, variants }) => {
            const column = family.endsWith('Badge') || family.endsWith('Highlight') ? 232 : width;
            return (
              <section key={family} data-family={family}>
                <h2 className="ss-type-heading-h3">
                  {family}{' '}
                  <span className="ss-type-label-small text-ss-text-secondary">
                    · {variants.length}
                  </span>
                </h2>
                <div
                  className="ss-examples"
                  style={{
                    gridTemplateColumns:
                      group.length > 1
                        ? '1fr'
                        : `repeat(auto-fill, minmax(min(100%, ${family.startsWith('Card/') ? Math.floor(column * 0.88) : column}px), 1fr))`,
                  }}
                >
                  {variants.map((variant) => (
                    <Example key={variant.node} item={{ family, ...variant } as Specimen} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ))}
    </div>
  );
}
