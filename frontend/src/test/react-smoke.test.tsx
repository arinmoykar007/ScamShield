import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

function EchoFixture() {
  const [draft, setDraft] = useState('');
  const [result, setResult] = useState('Waiting');

  return (
    <>
      <label>
        Test input
        <input value={draft} onChange={(event) => setDraft(event.target.value)} />
      </label>
      <button type="button" disabled={!draft} onClick={() => setResult(draft)}>
        Echo
      </button>
      <output>{result}</output>
    </>
  );
}

it('ignores a disabled click, then echoes typed text on activation', async () => {
  const user = userEvent.setup();
  render(<EchoFixture />);
  const input = screen.getByRole('textbox', { name: 'Test input' });
  const button = screen.getByRole('button', { name: 'Echo' });
  const output = screen.getByRole('status');

  expect(button).toBeDisabled();
  await user.click(button);
  expect(output).toHaveTextContent('Waiting');

  await user.type(input, 'Fixture text');
  expect(input).toHaveValue('Fixture text');
  expect(button).toBeEnabled();
  await user.click(button);
  expect(output).toHaveTextContent('Fixture text');
});

it('starts with the previous render removed and mounts a fresh fixture', () => {
  expect(document.body).toBeEmptyDOMElement();
  render(<EchoFixture />);
  expect(screen.getByRole('textbox', { name: 'Test input' })).toHaveValue('');
});
