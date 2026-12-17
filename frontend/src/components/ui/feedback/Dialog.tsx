import { ui } from '../../../locales/ui';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Button, IconButton } from '../buttons';
import '../../shared/data/data.css';
import './feedback.css';

export type DialogCopy = {
  title: string;
  description: string;
  cancel: string;
  confirm: string;
  size?: 'small' | 'medium' | 'large';
  destructive?: boolean;
  closeLabel?: string;
  lang?: string;
  detail?: React.ReactNode;
};
type Actions = {
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  failureMessage?: string;
};

function Panel({ copy, id, actions }: { copy: DialogCopy; id: string; actions?: Actions }) {
  const {
    title,
    description,
    cancel,
    confirm,
    destructive,
    closeLabel = 'Close dialog',
    lang,
  } = copy;
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function submit() {
    if (!actions || locked.current) return;
    locked.current = true;
    setFailed(false);
    setPending(true);
    try {
      // The owner unmounts the dialog on success. Keep it locked until then.
      await actions.onConfirm();
    } catch {
      locked.current = false;
      setPending(false);
      setFailed(true);
    }
  }
  return (
    <div lang={lang} className="sd-surface sf-panel">
      <div className="sf-header">
        <h3 id={id} className="ss-type-heading-h3">
          {ui(title)}
        </h3>
        <IconButton
          aria-label={ui(closeLabel)}
          icon="X"
          appearance="ghost"
          className="sf-close"
          aria-disabled={pending}
          onClick={() => {
            if (!locked.current) actions?.onCancel();
          }}
        />
      </div>
      <p className="ss-type-body-small" id={id + '-body'}>
        {ui(description)}
      </p>
      {copy.detail}
      {failed && (
        <p role="alert">{ui(actions?.failureMessage ?? 'Action failed. Please try again.')}</p>
      )}
      <div className="sf-actions" aria-busy={pending}>
        <Button
          data-cancel=""
          appearance="secondary"
          aria-disabled={pending}
          onClick={() => {
            if (!locked.current) actions?.onCancel();
          }}
        >
          {cancel}
        </Button>
        <Button
          appearance={destructive ? 'destructive' : 'primary'}
          aria-disabled={pending}
          onClick={submit}
        >
          {confirm}
        </Button>
      </div>
    </div>
  );
}

export function DialogSpecimen({ copy }: { copy: DialogCopy }) {
  const id = useId();
  return (
    <div inert className="sf-dialog" data-size={copy.size}>
      <Panel id={id} copy={copy} />
    </div>
  );
}

// A session warning temporarily suspends the current dialog without losing its draft.
const dialogs: HTMLDialogElement[] = [];
function activate(dialog: HTMLDialogElement) {
  if (dialog.showModal) dialog.showModal();
  else dialog.open = true;
  dialog.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
}
function hide(dialog: HTMLDialogElement) {
  if (dialog.close) dialog.close();
  else dialog.open = false;
}
export function Dialog({ copy, ...actions }: { copy: DialogCopy } & Actions) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.toggleAttribute('data-gutter', document.documentElement.clientWidth < window.innerWidth);
    const previous = dialogs.at(-1);
    if (previous) hide(previous);
    dialogs.push(dialog);
    activate(dialog);
    return () => {
      const top = dialogs.at(-1) === dialog;
      dialogs.splice(dialogs.indexOf(dialog), 1);
      hide(dialog);
      if (!top) return;
      const resume = dialogs.at(-1);
      if (resume?.isConnected) activate(resume);
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        (!resume || resume.contains(trigger))
      )
        trigger.focus({ preventScroll: true });
    };
  }, []);
  function cancel() {
    if (!ref.current?.querySelector('[aria-busy="true"]')) actions.onCancel();
  }
  return (
    <dialog
      ref={ref}
      className="sf-dialog"
      data-size={copy.size}
      aria-modal="true"
      aria-labelledby={id}
      aria-describedby={id + '-body'}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          cancel();
        }
        if (e.key !== 'Tab') return;
        const buttons = e.currentTarget.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]',
        );
        const first = buttons[0],
          last = buttons[buttons.length - 1];
        if (e.shiftKey ? e.target === first : e.target === last) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }}
    >
      <Panel copy={copy} actions={actions} id={id} />
    </dialog>
  );
}
