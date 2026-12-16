/// <reference types="node" />
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import source from '../../../../docs/design-system/DESIGN_TOKENS.json';

it('matches all 39 literal measurements in px including zero', () => {
  const css = readFileSync(new URL('./dimensions.css', import.meta.url), 'utf8');
  const entries = css
    .trim()
    .match(/^:root\s*\{([^{}]+)\}$/)?.[1]
    .trim()
    .split(/;\s*/);

  const expected = [source.spacing, source.radii, source.borders, source.dimensions].flatMap(
    (group) =>
      group.records.map(
        ({ name, value }) => '--ss-' + name.replaceAll('/', '-') + ': ' + value + 'px',
      ),
  );
  expect(expected).toHaveLength(39);
  expect(new Set(expected.map((line) => line.split(':')[0])).size).toBe(expected.length);
  expect(entries).toBeDefined();
  expect(entries?.pop()).toBe('');
  expect(entries?.sort()).toEqual(expected.sort());
});
