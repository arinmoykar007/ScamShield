import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi, expectTypeOf } from 'vitest';
import { Button, IconButton, type IconButtonProps } from './index';
import { ButtonGallery } from '../../../pages/design-system/ButtonGallery';

const gallery = document.createElement('div');
gallery.innerHTML = renderToStaticMarkup(<ButtonGallery />);
const standard = [
  'primary',
  'secondary',
  'outline',
  'ghost',
  'destructive',
  'destructiveOutline',
  'link',
  'inverse',
];
const icon = standard.filter((a) => a !== 'link' && a !== 'destructiveOutline');
const cases = Object.entries({ Standard: standard, IconOnly: icon }).flatMap(
  ([kind, appearances]) =>
    appearances.flatMap((appearance) =>
      ['small', 'default', 'large'].flatMap((size, i) =>
        ['Default', 'Hover', 'Pressed', 'Focus', 'Disabled', 'Loading'].map((state) => ({
          kind,
          appearance,
          size,
          state,
          pixels: [16, 20, 24][i],
        })),
      ),
    ),
);

it.each(cases)('$kind $appearance $size $state', ({ kind, appearance, size, state, pixels }) => {
  const selector =
    '[data-kind="' +
    kind +
    '"] [data-appearance="' +
    appearance +
    '"] [data-size="' +
    size +
    '"] [data-preview="' +
    state +
    '"]';
  const matches = gallery.querySelectorAll<HTMLButtonElement>(selector + ' button');
  expect(matches).toHaveLength(1);
  const button = matches[0];
  expect(button).toHaveClass('ss-button-' + appearance, 'ss-type-button-' + size);
  expect(button.type).toBe('button');
  const busy = state === 'Loading';
  expect(button.disabled).toBe(busy || state === 'Disabled');
  expect(button.getAttribute('aria-busy')).toBe(busy ? 'true' : null);
  if (kind === 'Standard') expect(button.textContent).toBe('Continue');
  else expect(button.getAttribute('aria-label')).toBe('Search');
  const glyphs = button.querySelectorAll('svg');
  expect(glyphs).toHaveLength(busy || kind === 'IconOnly' ? 1 : 0);
  for (const glyph of glyphs) {
    expect(glyph.getAttribute('aria-hidden')).toBe('true');
    expect(glyph.getAttribute('width')).toBe(String(pixels));
    expect(glyph.getAttribute('stroke')).toBe('currentColor');
  }
});

it('limits icon appearances and rejects missing or empty names', () => {
  expectTypeOf<IconButtonProps['appearance']>().toEqualTypeOf<
    'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'inverse' | undefined
  >();
  expectTypeOf<IconButtonProps>().toExtend<{ 'aria-label': string }>();
  expect(() => renderToStaticMarkup(<IconButton icon="Search" aria-label=" " />)).toThrow(
    /aria-label/,
  );
  expect(gallery.querySelectorAll('[data-kind=Standard] button')).toHaveLength(144);
  expect(gallery.querySelectorAll('[data-kind=IconOnly] button')).toHaveLength(108);
});

it('forwards refs and native attributes and activates with pointer, Space and Enter', async () => {
  const first = createRef<HTMLButtonElement>(),
    second = createRef<HTMLButtonElement>();
  const onClick = vi.fn(),
    user = userEvent.setup();
  render(
    <>
      <Button
        ref={first}
        onClick={onClick}
        name="action"
        value="next"
        fullWidth
        leadingIcon="Search"
        trailingIcon="ChevronRight"
      >
        Continue
      </Button>
      <IconButton ref={second} aria-label="Search" icon="Search" onClick={onClick} />
    </>,
  );
  expect(first.current).toHaveClass('w-full');
  expect(first.current).toHaveValue('next');
  expect(first.current?.querySelectorAll('svg')).toHaveLength(2);
  expect(second.current).toHaveAccessibleName('Search');
  for (const ref of [first, second]) {
    await user.tab();
    expect(ref.current).toHaveFocus();
    await user.keyboard('{Enter} ');
    await user.click(ref.current!);
  }
  expect(onClick).toHaveBeenCalledTimes(6);
});

it('submits or resets only when requested', async () => {
  const user = userEvent.setup(),
    submit = vi.fn(),
    reset = vi.fn();
  render(
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onReset={reset}
    >
      <Button>Default</Button>
      <Button type="submit">Submit</Button>
      <IconButton type="reset" icon="X" aria-label="Reset" />
    </form>,
  );
  await user.click(screen.getByText('Default'));
  expect(submit).not.toHaveBeenCalled();
  await user.click(screen.getByText('Submit'));
  await user.click(screen.getByRole('button', { name: 'Reset' }));
  expect(submit).toHaveBeenCalledOnce();
  expect(reset).toHaveBeenCalledOnce();
});

it.each(['disabled', 'loading'])('blocks %s activation and preserves names', async (state) => {
  const onClick = vi.fn(),
    user = userEvent.setup();
  const props = {
    disabled: state === 'disabled',
    loading: state === 'loading',
    onClick,
    type: 'submit' as const,
  };
  render(
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onClick();
      }}
    >
      <Button {...props} leadingIcon="Search" trailingIcon="ChevronRight">
        Continue
      </Button>
      <IconButton {...props} icon="Search" aria-label="Search" />
      <Button>Next</Button>
    </form>,
  );
  for (const name of ['Continue', 'Search']) {
    const button = screen.getByRole('button', { name });
    expect(button).toBeDisabled();
    await user.click(button);
    button.click();
    if (state === 'loading') {
      expect(button.querySelectorAll('svg')).toHaveLength(1);
      expect(button.querySelector('path')?.getAttribute('d')).toMatch(/^M21 12C/);
    }
  }
  await user.tab();
  expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  expect(onClick).not.toHaveBeenCalled();
});
