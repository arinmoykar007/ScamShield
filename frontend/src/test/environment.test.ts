// @vitest-environment node
import { expect, it, vi } from 'vitest';

const fixture = {
  format: (value: number) => value.toFixed(2),
};

it('runs typed code without a DOM and records calls to a spy', () => {
  expect(typeof document).toBe('undefined');
  const spy = vi.spyOn(fixture, 'format').mockReturnValue('mocked');
  expect(fixture.format(3)).toBe('mocked');
  expect(spy).toHaveBeenCalledWith(3);
});

it('restores the original method between tests', () => {
  expect(vi.isMockFunction(fixture.format)).toBe(false);
  expect(fixture.format(3)).toBe('3.00');
});
