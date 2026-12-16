import { useEffect, useRef } from 'react';

// Mount the live region before inserting text. Keep interactive controls outside it.
export function Announcement({ urgent, text }: { urgent: boolean; text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const region = ref.current!;
    const frame = requestAnimationFrame(() => {
      region.textContent = text;
    });
    return () => {
      cancelAnimationFrame(frame);
      region.textContent = '';
    };
  }, [text, urgent]);
  return (
    <span className="sr-only" role={urgent ? 'alert' : 'status'} aria-atomic="true" ref={ref} />
  );
}
