import { useRef, useState, type ReactNode } from 'react';
import { Button } from '../../components/ui/buttons';
import { Select } from '../../components/ui/forms';
import { AccountControl } from '../../components/ui/navigation/Account';
import { NotificationControl } from '../../components/ui/navigation/Notifications';
import { Dialog, DialogSpecimen, type DialogCopy } from '../../components/ui/feedback/Dialog';
import { Notification, ToastViewport } from '../../components/ui/feedback/Notifications';
import { useToasts } from '../../components/ui/feedback/useToasts';
import { SharedState, type StateCopy } from '../../components/ui/feedback/SharedState';
import { user, notices } from './navigationInventory';
import { dialogs, items, states, tones } from './feedbackInventory';
import './feedback-gallery.css';

const localized: DialogCopy[] = [
  {
    lang: 'hi',
    title: 'विवरण की समीक्षा करें',
    description: 'आगे बढ़ने से पहले जानकारी की समीक्षा करें।',
    cancel: 'रद्द करें',
    confirm: 'जारी रखें',
    closeLabel: 'बंद करें',
  },
  {
    lang: 'bn',
    title: 'বিবরণ পর্যালোচনা করুন',
    description: 'এগিয়ে যাওয়ার আগে তথ্য পর্যালোচনা করুন।',
    cancel: 'বাতিল করুন',
    confirm: 'চালিয়ে যান',
    closeLabel: 'বন্ধ করুন',
  },
];
const choices = [...dialogs, ...localized];
function Playground() {
  const [open, setOpen] = useState<DialogCopy>();
  const [selected, setSelected] = useState('4');
  const [state, setState] = useState('0');
  const [tone, setTone] = useState('2');
  const [banner, setBanner] = useState<(typeof tones)[number]>();
  const showBanner = useRef<HTMLButtonElement>(null);
  const [inbox, setInbox] = useState(notices);
  const [result, setResult] = useState('No action yet.');
  const toasts = useToasts();
  const active: StateCopy = states[Number(state)];
  function read(id?: string) {
    setInbox((rows) => rows.map((row) => (!id || row.id === id ? { ...row, unread: false } : row)));
  }
  return (
    <section className="fg-live">
      <h2 className="ss-type-heading-h2">Feedback playground</h2>
      <p className="ss-type-body-small">
        Simulated examples only. Actions and analysis results do not change any real data.
      </p>
      <div className="fg-tools">
        <Select
          label="Dialog"
          options={choices.map((d, i) => ({
            value: String(i),
            label: 'variant' in d ? d.variant : d.lang === 'hi' ? 'हिन्दी' : 'বাংলা',
            lang: 'lang' in d ? (d.lang as 'hi' | 'bn') : undefined,
          }))}
          value={selected}
          onValueChange={setSelected}
        />
        <Button onClick={() => setOpen(choices[Number(selected)])}>Open dialog</Button>
        <Select
          label="Notification"
          options={tones.map((t, i) => ({ value: String(i), label: t.tone }))}
          value={tone}
          onValueChange={setTone}
        />
        <Button appearance="secondary" onClick={() => toasts.enqueue(tones[Number(tone)])}>
          Queue toast
        </Button>
        <Button
          appearance="secondary"
          ref={showBanner}
          onClick={() => setBanner(tones[Number(tone)])}
        >
          Show banner
        </Button>
        <NotificationControl notices={inbox} onRead={read} onReadAll={() => read()} />
        <AccountControl
          compact
          user={user}
          onAction={(label) => (label === 'Sign out' ? setOpen(dialogs[6]) : setResult(label))}
        />
      </div>
      <div className="fg-tools">
        <Select
          label="Shared state"
          value={state}
          onValueChange={setState}
          options={states.map((s, i) => ({ value: String(i), label: s.variant }))}
        />
        <p role="status" className="ss-type-body-small">
          Demo activity · {result}
        </p>
      </div>
      <div className="fg-grid">
        <SharedState state={active} onAction={() => setResult(active.action ?? '')} />
        {banner && (
          <Notification
            kind="Banner"
            message={banner}
            onDismiss={() => {
              setBanner(undefined);
              showBanner.current?.focus();
            }}
          />
        )}
      </div>
      <ToastViewport toasts={toasts} />
      {open && (
        <Dialog
          copy={open}
          onConfirm={() => {
            setResult(open.confirm);
            setOpen(undefined);
          }}
          onCancel={() => {
            setResult(open.cancel);
            setOpen(undefined);
          }}
        />
      )}
    </section>
  );
}
function Sample({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div data-feedback={id}>
      <p className="ss-type-label-default text-ss-text-secondary">{label}</p>
      {children}
    </div>
  );
}
export function FeedbackGallery() {
  return (
    <div className="fg-gallery">
      <Playground />
      <section id="fg-modals">
        <h2 className="ss-type-heading-h2">Modals</h2>
        <div className="fg-grid">
          {dialogs.map((copy) => (
            <Sample
              key={copy.id}
              id={copy.id}
              label={
                copy.family === 'Modal anatomy'
                  ? copy.family
                  : copy.family.split('/')[1] + ' · ' + copy.variant
              }
            >
              <DialogSpecimen copy={copy} />
            </Sample>
          ))}
        </div>
      </section>
      <section id="fg-notifications">
        <h2 className="ss-type-heading-h2">Notifications</h2>
        <div className="fg-grid fg-notes">
          {tones.flatMap((message) =>
            (['Toast', 'Banner'] as const).map((kind) => {
              const id = kind === 'Toast' ? message.toast : message.banner;
              return (
                <Sample key={id} id={id} label={kind + ' · ' + message.tone}>
                  <Notification preview kind={kind} message={message} />
                </Sample>
              );
            }),
          )}
        </div>
        <div className="fg-grid">
          {items.map((message) => (
            <Sample key={message.id} id={message.id} label={'Item · ' + message.tone}>
              <Notification preview kind="Item" message={message} />
            </Sample>
          ))}
        </div>
      </section>
      <section id="fg-shared">
        <h2 className="ss-type-heading-h2">Shared states</h2>
        <div className="fg-grid">
          {states.map((state) => (
            <Sample
              key={state.id}
              id={state.id}
              label={state.kind === state.variant ? state.kind : state.kind + ' · ' + state.variant}
            >
              <SharedState state={state} preview />
            </Sample>
          ))}
        </div>
      </section>
    </div>
  );
}
