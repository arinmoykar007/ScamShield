import { illustrations } from './artwork';
export type IllustrationName = keyof typeof illustrations;

// Pass an empty alternative only when the surrounding text conveys the meaning.
export function Illustration({ name, alt }: { name: IllustrationName; alt: string }) {
  return (
    <img
      src={illustrations[name]}
      alt={alt}
      width={240}
      height={180}
      style={{ maxWidth: '100%', height: 'auto' }}
    />
  );
}
