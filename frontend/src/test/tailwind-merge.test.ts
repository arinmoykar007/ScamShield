// @vitest-environment node
import { twMerge } from 'tailwind-merge';
import { describe, expect, it } from 'vitest';

// Assemble utility strings at runtime so Tailwind does not emit test-only CSS.
const utility = (prefix: string, value: string) => `${prefix}${value}`;

describe('standard utility resolution', () => {
  it('keeps the last padding and preserves an independent radius', () => {
    const padding = utility('p-', '2');
    const radius = utility('rounded-', 'lg');
    expect(twMerge(utility('p-', '4'), radius, padding)).toBe(`${radius} ${padding}`);
  });
});

describe('3.7.3 characterization only, not desired design system behaviour', () => {
  it.each([
    ['text-', 'ss-body-default', 'ss-text-primary'],
    ['border-', 'ss-focus', 'ss-border-default'],
  ])('mistakes a custom %s measurement for a colour', (prefix, size, colour) => {
    const first = utility(prefix, size);
    const second = utility(prefix, colour);
    expect(twMerge(first, second)).toBe(second);
    expect(twMerge(second, first)).toBe(first);
  });

  it.each([
    ['p-', 'ss-24', 'ss-32'],
    ['rounded-', 'ss-default', 'ss-full'],
    ['ss-type-', 'body-default', 'body-small'],
  ])('leaves conflicting %s names together', (prefix, a, b) => {
    const pair = [utility(prefix, a), utility(prefix, b)];
    expect(twMerge(pair)).toBe(pair.join(' '));
  });
});

describe('candidate alternatives in isolation', () => {
  it.each([
    ['p-', '[var(--ss-space-24)]', '2'],
    ['rounded-', '[var(--ss-radius-default)]', 'lg'],
  ])('resolves variable-backed %s overrides in either order', (prefix, variable, standard) => {
    const first = utility(prefix, variable);
    const second = utility(prefix, standard);
    expect(twMerge(first, second)).toBe(second);
    expect(twMerge(second, first)).toBe(first);
  });

  it.each([
    [utility('ss-type-', 'body-default'), utility('text-', 'ss-text-primary')],
    [
      utility('border-[length:', 'var(--ss-size-border-focus)]'),
      utility('border-', 'ss-border-default'),
    ],
  ])('preserves %s alongside its colour', (measurement, colour) => {
    expect(twMerge(measurement, colour)).toBe(`${measurement} ${colour}`);
    expect(twMerge(colour, measurement)).toBe(`${colour} ${measurement}`);
  });
});
