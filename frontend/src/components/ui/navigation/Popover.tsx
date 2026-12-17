import { ui } from '../../../locales/ui';
import { useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';

export type TriggerProps = {
  ref?: Ref<HTMLButtonElement>;
  open: boolean;
  controls?: string;
  onClick: () => void;
};
type Props = {
  label: string;
  trigger: (props: TriggerProps) => ReactNode;
  children: (dismiss: () => void) => ReactNode;
};

// Disclosures remain next to their trigger in tab order. Only placement is fixed.
export function Popover({ label, trigger, children }: Props) {
  const id = useId();
  const [state, setState] = useState<'closed' | 'open' | 'restore'>('closed');
  const open = state === 'open';
  const button = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  function dismiss() {
    setState('restore');
  }
  useLayoutEffect(() => {
    const anchor = button.current,
      box = panel.current;
    if (state === 'restore') anchor?.focus({ preventScroll: true });
    if (state !== 'open' || !anchor || !box) return;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) {
        setState('closed');
        return;
      }
      // Topbar dropdowns sit 4px below the whole 72px row, regardless of trigger height.
      const bottom = anchor.closest('.sn-top')?.getBoundingClientRect().bottom ?? r.bottom;
      const below = innerHeight - bottom - 4,
        above = r.top - 4;
      const flip = below < box.scrollHeight && above > below;
      Object.assign(box.style, {
        left:
          Math.max(
            0,
            Math.min(
              r.right - box.offsetWidth,
              document.documentElement.clientWidth - box.offsetWidth,
            ),
          ) + 'px',
        maxHeight: Math.max(0, flip ? above : below) + 'px',
        top: flip ? 'auto' : bottom + 4 + 'px',
        bottom: flip ? innerHeight - r.top + 4 + 'px' : 'auto',
      });
    };
    const outside = (event: Event) => {
      if (
        event.target instanceof Node &&
        !anchor.contains(event.target) &&
        !box.contains(event.target)
      )
        setState('closed');
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss();
      }
    };
    place();
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [state]);
  return (
    <>
      {trigger({
        ref: button,
        open,
        controls: open ? id : undefined,
        onClick: () => setState(open ? 'closed' : 'open'),
      })}
      {open && (
        <div className="sn-popup" id={id} ref={panel} role="group" aria-label={ui(label)}>
          {children(dismiss)}
        </div>
      )}
    </>
  );
}

type Side = 'Left' | 'Right' | 'Top' | 'Bottom';
export function Tooltip({
  label,
  placement = 'Right',
  pointer = true,
  id,
}: {
  label: string;
  placement?: Side;
  pointer?: boolean;
  id?: string;
}) {
  return (
    <span
      className="sn-tip ss-type-label-small"
      role="tooltip"
      id={id}
      data-side={placement}
      data-pointer={pointer}
    >
      {label}
    </span>
  );
}
export function Hint({ label, children }: { label: string; children: (id?: string) => ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState<{ left: number; top: number; side: Side }>();
  function show() {
    const r = ref.current!.getBoundingClientRect();
    const left = r.right + 8;
    const flip = left + 216 > document.documentElement.clientWidth;
    setPoint({
      left: flip ? r.left - 8 : left,
      top: Math.min(innerHeight - 24, Math.max(24, r.top + r.height / 2)),
      side: flip ? 'Left' : 'Right',
    });
  }
  const hide = () => setPoint(undefined);
  const visible = !!point;
  useLayoutEffect(() => {
    if (!visible) return;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [visible]);
  return (
    <div
      ref={ref}
      className="sn-hint"
      onFocus={show}
      onBlur={hide}
      onMouseEnter={show}
      onMouseLeave={hide}
      onKeyDown={(e) => {
        if (e.key === 'Escape') hide();
      }}
    >
      {children(point ? id : undefined)}
      {point && (
        <span
          className="sn-floating-tip"
          style={{
            left: point.left,
            top: point.top,
            transform: point.side === 'Left' ? 'translate(-100%,-50%)' : 'translateY(-50%)',
          }}
        >
          <Tooltip label={label} id={id} placement={point.side} />
        </span>
      )}
    </div>
  );
}
