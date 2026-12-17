import { useState } from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { it, expect, vi } from 'vitest';
import { FeedbackGallery } from '../../../pages/design-system/FeedbackGallery';
import { dialogs, items, states, tones } from '../../../pages/design-system/feedbackInventory';
import { Dialog } from './Dialog';
import { Notification, ToastViewport } from './Notifications';
import { useToasts } from './useToasts';
import { SharedState } from './SharedState';

it('temporarily suspends and restores the previous dialog', () => {
  const first = <Dialog copy={dialogs[4]} onConfirm={vi.fn()} onCancel={vi.fn()} />;
  const { rerender } = render(<>{first}</>);
  rerender(
    <>
      {first}
      <Dialog copy={dialogs[0]} onConfirm={vi.fn()} onCancel={vi.fn()} />
    </>,
  );
  expect(document.querySelectorAll('dialog[open]')).toHaveLength(1);
  rerender(<>{first}</>);
  expect(screen.getByRole('dialog', { name: 'Delete scan?' })).toBeVisible();
});

it('keeps 35 unique inert references out of live announcements', () => {
  const { container } = render(<FeedbackGallery />);
  const specimens = Array.from(container.querySelectorAll('[data-feedback]'));
  expect(specimens).toHaveLength(35);
  expect(new Set(specimens.map((el) => el.getAttribute('data-feedback'))).size).toBe(35);
  for (const sample of specimens) {
    expect(sample.querySelector('[inert]')).toBeTruthy();
    expect(sample.querySelector('[role=status],[role=alert]')).toBeNull();
  }
});

it('names the dialog, contains focus in both directions and restores the opener', async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        {open && <Dialog copy={dialogs[4]} onConfirm={confirm} onCancel={() => setOpen(false)} />}
      </>
    );
  }
  render(<Example />);
  const opener = screen.getByText('Open');
  await user.click(opener);
  expect(screen.getByRole('dialog', { name: 'Delete scan?' })).toHaveAccessibleDescription(
    dialogs[4].description,
  );
  expect(screen.getByText('Cancel').parentElement).toHaveFocus();
  await user.tab({ shift: true });
  await user.tab({ shift: true });
  expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
  await user.tab();
  expect(screen.getByLabelText('Close dialog')).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(opener).toHaveFocus();
  await user.click(opener);
  await user.keyboard('{Enter}');
  expect(opener).toHaveFocus();
  expect(confirm).not.toHaveBeenCalled();
});

it.each(dialogs)('preserves $variant actions and only confirms explicitly', async (copy) => {
  const user = userEvent.setup();
  const cancel = vi.fn(),
    confirm = vi.fn();
  render(<Dialog copy={copy} onCancel={cancel} onConfirm={confirm} />);
  await user.click(screen.getByText(copy.cancel));
  await user.click(screen.getByLabelText('Close dialog'));
  fireEvent.click(screen.getByRole('dialog'));
  expect(cancel).toHaveBeenCalledTimes(3);
  expect(confirm).not.toHaveBeenCalled();
  const action = screen.getByRole('button', { name: copy.confirm });
  expect(action).toHaveClass(
    ['Discard', 'Delete'].includes(copy.variant) ? 'ss-button-destructive' : 'ss-button-primary',
  );
  await user.dblClick(action);
  await user.keyboard('{Escape}');
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(cancel).toHaveBeenCalledTimes(3);
});

it('allows retry only after failure', async () => {
  const confirm = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(undefined);
  render(<Dialog copy={dialogs[4]} onConfirm={confirm} onCancel={vi.fn()} />);
  fireEvent.click(screen.getByText('Delete'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Action failed');
  fireEvent.click(screen.getByText('Delete'));
  expect(confirm).toHaveBeenCalledTimes(2);
});

it.each(tones)('announces and dismisses $tone feedback', async (message) => {
  const dismiss = vi.fn();
  render(<Notification kind="Banner" message={message} onDismiss={dismiss} />);
  const region = screen.getByRole(['Warning', 'Error'].includes(message.tone) ? 'alert' : 'status');
  await waitFor(() => expect(region).toHaveTextContent(message.description));
  fireEvent.click(screen.getByLabelText('Dismiss ' + message.title));
  expect(dismiss).toHaveBeenCalledOnce();
});

it('identifies unread messages and omits the empty item close button', () => {
  const { rerender } = render(<Notification kind="Item" message={items[0]} onDismiss={vi.fn()} />);
  expect(screen.getByRole('heading')).toHaveAccessibleName('Unread New safety tip');
  rerender(<Notification kind="Item" message={items[2]} onDismiss={vi.fn()} />);
  expect(screen.queryByRole('button')).toBeNull();
});

it('queues without replacing a warning and restores focus after dismissal', async () => {
  const user = userEvent.setup();
  function Queue() {
    const toasts = useToasts();
    return (
      <>
        <button
          onClick={() => {
            toasts.enqueue(tones[2]);
            toasts.enqueue(tones[0]);
          }}
        >
          Notify
        </button>
        <ToastViewport toasts={toasts} />
      </>
    );
  }
  render(<Queue />);
  const opener = screen.getByText('Notify');
  await user.click(opener);
  expect(screen.queryByText('Scan saved')).toBeNull();
  await user.click(screen.getByLabelText('Dismiss Potential risk detected'));
  expect(opener).toHaveFocus();
  await user.click(screen.getByLabelText('Dismiss Scan saved'));
  expect(screen.queryByRole('status')).toBeNull();
});

it.each(states)('renders $variant with the correct action or busy state', (state) => {
  const action = vi.fn();
  const { container } = render(<SharedState state={state} onAction={action} />);
  const status = screen.getByRole(state.kind === 'Error' ? 'alert' : 'status');
  expect(status.closest('[aria-busy=true]')).toBeNull();
  if ('action' in state) {
    fireEvent.click(screen.getByRole('button', { name: state.action }));
    expect(action).toHaveBeenCalledOnce();
  } else expect(screen.queryByRole('button')).toBeNull();
  if (state.kind === 'Loading')
    expect(container.querySelectorAll('[aria-busy=true] > [aria-hidden=true]')).toHaveLength(2);
  if (state.kind === 'Processing') {
    expect(screen.getByRole('progressbar', { name: state.title })).not.toHaveAttribute(
      'aria-valuenow',
    );
    expect(container.textContent).not.toContain('%');
  }
});
