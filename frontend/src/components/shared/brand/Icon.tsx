import { icons, type IconName } from './icons';

export type IconSize = 16 | 20 | 24 | 32;
type IconProps = { name: IconName; size?: IconSize; label?: string };

// Only extract path data from the reviewed path-only exports. Never inject SVG markup.
function paths(svg: string) {
  return Array.from(svg.matchAll(/<path d="([^"]+)"/g), (match) => match[1]);
}
export function Icon({ name, size = 20, label }: IconProps) {
  const Component = icons[name];
  const accessible = label?.trim()
    ? { role: 'img', 'aria-label': label.trim() }
    : { 'aria-hidden': true };
  if (typeof Component !== 'string') return <Component {...accessible} size={size} />;
  return (
    <svg
      {...accessible}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths(Component).map((d, index) => (
        <path key={index} d={d} />
      ))}
    </svg>
  );
}
