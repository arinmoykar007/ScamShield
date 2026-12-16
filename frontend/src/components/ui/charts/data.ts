export type RangeDays = 7 | 30 | 90;
export type Point = { label: string; value: number };
export type Segment = Point & { fill: string };
export function distribution(segments: readonly Segment[]) {
  const total = segments.reduce((sum, item) => sum + item.value, 0);
  return {
    total,
    items: segments.map((item) => ({
      ...item,
      percentage: total ? Number(((item.value * 100) / total).toFixed(2)) : 0,
    })),
  };
}
export function scaleFor(points: readonly Point[]) {
  const max = points.reduce((n, p) => Math.max(n, p.value), 80);
  const step = Math.ceil(max / 4);
  return [0, step, step * 2, step * 3, step * 4];
}
