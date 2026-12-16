import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { useForm } from 'react-hook-form';
import * as F from './index';
import { inventory, type Family } from '../../../pages/design-system/formInventory';
import { FormSpecimen } from '../../../pages/design-system/FormSpecimen';

const cases = (Object.keys(inventory) as Family[]).flatMap((family) =>
  inventory[family].map((item) => ({ ...item, family })),
);
const counts = [24, 9, 4, 5, 24, 7, 5, 12, 8, 8, 7, 4, 6, 4, 5, 1, 5, 6];
it('accounts for every family, node and variant once', () => {
  expect(Object.values(inventory).map((v) => v.length)).toEqual(counts);
  expect(new Set(cases.map((v) => v.id)).size).toBe(144);
  expect(new Set(cases.map((v) => [v.family, v.option, v.state].join('/'))).size).toBe(144);
});
it.each(cases)('$family $state $option $id', (item) => {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(<FormSpecimen {...item} />);
  expect(root.textContent?.trim()).toBeTruthy();
  const input = root.querySelector('input,textarea,button');
  if (item.state === 'Disabled')
    expect(root.querySelector(':disabled,[aria-disabled=true]')).toBeTruthy();
  if (item.state === 'Error')
    expect(root.querySelector('[aria-invalid=true],[data-tone=error]')).toBeTruthy();
  if (item.state === 'ReadOnly') expect(input?.hasAttribute('readonly')).toBe(true);
  if (item.state === 'Open')
    expect(root.querySelectorAll('[role=option]')).toHaveLength(item.family === 'Select' ? 4 : 3);
  if (item.family === 'Select' && item.state === 'Selected') {
    expect(root.querySelector('select')?.value).toBe('Phishing');
    expect(root.querySelector('[role=combobox]')?.textContent).toBe('Phishing');
  }
  if (item.family === 'DateField' && item.state !== 'Error') {
    expect(input?.getAttribute('type')).toBe('date');
    expect(root.textContent).toContain('Use the date format shown by your browser.');
  }
  if (item.family === 'FileItem')
    expect(!!root.querySelector('div[role=progressbar]')).toBe(item.state === 'Uploading');
  if (item.family === 'OTPField') expect(root.querySelectorAll('.sf-cells>span')).toHaveLength(6);
  if (item.family === 'PasswordField')
    expect(input?.getAttribute('type')).toBe(item.option === 'Hidden' ? 'password' : 'text');
  if (item.family === 'TextField' || item.family === 'TextArea')
    expect(root.querySelector('.sf-control')?.getAttribute('data-size')).toBe(
      item.option.toLowerCase(),
    );
  if (item.family === 'Radio' || item.family === 'Checkbox' || item.family === 'Switch')
    expect(input?.hasAttribute('checked')).toBe(
      ['On', 'Selected', 'Checked'].includes(item.option),
    );
  if (item.family === 'PasswordStrength')
    expect(root.querySelectorAll('[data-lit=true]')).toHaveLength(
      ['Neutral', 'Weak', 'Fair', 'Strong'].indexOf(item.state),
    );
});

it('associates unique IDs, native refs and validation feedback', async () => {
  const user = userEvent.setup(),
    ref = createRef<HTMLInputElement>();
  render(
    <>
      <F.TextField
        ref={ref}
        label="Name"
        required
        error="Required entry"
        aria-describedby="external"
      />
      <p id="external">Hint</p>
      <F.TextArea label="Notes" maxLength={10} />
    </>,
  );
  const field = screen.getByRole('textbox', { name: 'Name' });
  expect(field).toBe(ref.current);
  expect(field).toHaveAccessibleDescription('Hint Required entry');
  expect(field).toBeRequired();
  expect(field).toBeInvalid();
  const notes = screen.getByLabelText('Notes');
  expect(notes.id).not.toBe(field.id);
  await user.type(notes, 'hi');
  expect(screen.getByText('2 / 10')).toBeInTheDocument();
});
it('retains password focus and value and clears search without submitting', async () => {
  const user = userEvent.setup(),
    submit = vi.fn(),
    search = vi.fn();
  render(
    <form onSubmit={submit}>
      <F.PasswordField label="Secret" />
      <F.SearchField label="Query" onSearchValue={search} />
    </form>,
  );
  const password = screen.getByLabelText('Secret');
  await user.type(password, 'example');
  await user.click(screen.getByLabelText('Show password'));
  expect(password).toHaveFocus();
  expect(password).toHaveValue('example');
  expect(password).toHaveAttribute('type', 'text');
  await user.click(screen.getByLabelText('Hide password'));
  expect(password).toHaveAttribute('type', 'password');
  const query = screen.getByRole('searchbox');
  await user.type(query, 'invoice{Enter}');
  expect(search).toHaveBeenCalledWith('invoice');
  await user.click(screen.getByLabelText('Clear search'));
  expect(query).toHaveValue('');
  expect(query).toHaveFocus();
  expect(submit).not.toHaveBeenCalled();
});
it('rejects incomplete or non-web URLs and enforces native date ranges', async () => {
  const user = userEvent.setup();
  render(
    <>
      <F.URLField label="Website" />
      <F.DateField label="When" min="2026-01-01" max="2026-12-31" />
    </>,
  );
  const url = screen.getByLabelText('Website');
  for (const text of ['https://', 'file:///local']) {
    await user.clear(url);
    await user.type(url, text);
    await user.tab();
    expect(url).toBeInvalid();
  }
  await user.clear(url);
  await user.type(url, 'https://example.org');
  expect(url).toBeValid();
  const date = screen.getByLabelText('When');
  fireEvent.change(date, { target: { value: '2025-01-01' } });
  expect(date).toBeInvalid();
  fireEvent.change(date, { target: { value: '2026-03-18' } });
  expect(date).toBeValid();
});
const options = [
  { label: 'One', value: '1' },
  { label: 'Two', value: '2', disabled: true },
  { label: 'Three', value: '3' },
];
it('supports keyboard select, disabled options, typeahead, Escape and outside clicks', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <>
      <F.Select label="Number" options={options} onValueChange={change} />
      <button>Outside</button>
    </>,
  );
  const button = screen.getByRole('combobox', { name: 'Number' });
  await user.tab();
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(change).toHaveBeenCalledWith('3');
  expect(button).toHaveFocus();
  await user.keyboard('o{Enter}');
  expect(button).toHaveTextContent('One');
  await user.click(button);
  await user.keyboard('{End}{Escape}');
  expect(button).toHaveFocus();
  expect(button).toHaveTextContent('One');
  await user.click(button);
  await user.click(screen.getByText('Outside'));
  expect(screen.queryByRole('listbox')).toBeNull();
});
it('submits registered fields and language codes with React Hook Form', async () => {
  const user = userEvent.setup(),
    save = vi.fn();
  function TestForm() {
    const { register, handleSubmit } = useForm();
    return (
      <form onSubmit={handleSubmit((data) => save(data))}>
        <F.TextField {...register('name')} label="Name" />
        <F.LanguageSelect {...register('lang')} />
        <button>Save</button>
      </form>
    );
  }
  render(<TestForm />);
  await user.type(screen.getByLabelText('Name'), 'demo');
  await user.click(screen.getByRole('combobox'));
  await user.click(screen.getByRole('option', { name: /Bengali/ }));
  await user.click(screen.getByText('Save'));
  expect(save).toHaveBeenCalledWith({ name: 'demo', lang: 'bn' });
});
it('uses native mixed state, radio grouping and switch keys', async () => {
  const user = userEvent.setup();
  render(
    <>
      <F.Checkbox label="Group" indeterminate />
      <F.Radio label="First" name="choice" defaultChecked />
      <F.Radio label="Second" name="choice" />
      <F.Switch label="Alerts" />
    </>,
  );
  const check = screen.getByRole('checkbox');
  expect(check).toBePartiallyChecked();
  await user.click(check);
  expect(check).toBeChecked();
  await user.tab();
  await user.keyboard('{ArrowRight}');
  expect(screen.getByLabelText('Second')).toBeChecked();
  await user.tab();
  await user.keyboard(' ');
  expect(screen.getByRole('switch')).toBeChecked();
});
it('accepts local selection and drops, rejects size, type and count', async () => {
  const user = userEvent.setup({ applyAccept: false }),
    files = vi.fn(),
    reject = vi.fn();
  render(
    <F.FileUpload
      label="Screenshot"
      accept=".png,image/jpeg"
      formats="PNG or JPEG"
      guidance="Local only"
      onFiles={files}
      onReject={reject}
      maxBytes={3}
    />,
  );
  const input = screen.getByLabelText('Screenshot'),
    good = new File(['a'], 'test.png', { type: 'image/png' });
  await user.upload(input, good);
  expect(files).toHaveBeenCalledWith([good]);
  for (const list of [
    [good],
    [good, good],
    [new File(['abcd'], 'test.png')],
    [new File(['x'], 'test.txt')],
  ])
    fireEvent.drop(input, { dataTransfer: { files: list } });
  expect(files).toHaveBeenCalledTimes(2);
  expect(reject).toHaveBeenCalledTimes(3);
  expect(screen.getByRole('status')).toHaveTextContent('Unsupported');
});
it('reports controlled progress and delegates retry and removal', async () => {
  const user = userEvent.setup(),
    onRemove = vi.fn(),
    onRetry = vi.fn(),
    props = { filename: 'test.png', sizeLabel: '2 MB', onRemove, onRetry };
  const { rerender } = render(<F.FileItem {...props} status="uploading" progress={36} />);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '36');
  rerender(<F.FileItem {...props} status="error" />);
  await user.click(screen.getByLabelText('Retry test.png'));
  await user.click(screen.getByLabelText('Remove test.png'));
  expect(onRemove).toHaveBeenCalledOnce();
  expect(onRetry).toHaveBeenCalledOnce();
});
it('pastes six digits, preserves zeros and supports editing and resend', async () => {
  const user = userEvent.setup(),
    resend = vi.fn();
  render(<F.OTPField label="Code" onResend={resend} />);
  const field = screen.getByRole('textbox', { name: 'Code' });
  await user.tab();
  await user.paste('01 23-45');
  expect(field).toHaveValue('012345');
  await user.keyboard('{ArrowLeft}{Backspace}9');
  expect(field).toHaveValue('012395');
  await user.click(screen.getByText('Resend code'));
  expect(resend).toHaveBeenCalledOnce();
});

it('keeps the select trigger and form value aligned with the controlled prop', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const view = (value: string) => (
    <form>
      <F.Select
        label="Number"
        name="number"
        options={options}
        value={value}
        onValueChange={change}
      />
    </form>
  );
  const { container, rerender } = render(view('1'));
  const trigger = screen.getByRole('combobox');
  const submitted = () => new FormData(container.querySelector('form')!).get('number');
  await user.click(trigger);
  await user.click(screen.getByRole('option', { name: 'Three' }));
  expect(change).toHaveBeenCalledWith('3');
  expect(trigger).toHaveTextContent('One');
  expect(submitted()).toBe('1');
  rerender(view('3'));
  expect(trigger).toHaveTextContent('Three');
  expect(submitted()).toBe('3');
});
