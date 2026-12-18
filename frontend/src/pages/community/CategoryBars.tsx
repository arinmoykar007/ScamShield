import { ui, numberText } from '../../locales/ui';
export function CategoryBars({ points }: { points: { label: string; value: number }[] }) {
  return (
    <>
      {points.length
        ? points.map((p, index) => (
            <div key={p.label}>
              <strong>
                {ui(p.label)} · {numberText(p.value)}
              </strong>
              <progress
                className="member-volume"
                data-rank={index + 1}
                aria-label={ui(p.label)}
                value={p.value}
                max={points[0].value}
              />
            </div>
          ))
        : ui('No reports for these filters.')}
    </>
  );
}
