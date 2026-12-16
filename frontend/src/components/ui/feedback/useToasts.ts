import { useRef, useState } from 'react';
import type { FeedbackMessage } from './Notifications';
// Present one persistent message at a time, including consecutive identical messages.
export function useToasts() {
  const next = useRef(0);
  const [queue, setQueue] = useState<
    { id: number; message: FeedbackMessage; trigger: Element | null }[]
  >([]);
  function enqueue(message: FeedbackMessage) {
    const entry = { message, id: next.current++, trigger: document.activeElement };
    setQueue((items) => [...items, entry]);
  }
  function dismiss() {
    const current = queue[0];
    if (!current) return;
    setQueue((items) => items.filter((item) => item.id !== current.id));
    if (current.trigger instanceof HTMLElement && current.trigger.isConnected)
      current.trigger.focus();
  }
  return { enqueue, dismiss, current: queue[0] };
}
