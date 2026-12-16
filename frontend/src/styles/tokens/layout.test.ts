/// <reference types="node" />
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import source from '../../../../docs/design-system/DESIGN_TOKENS.json';

function properties(file: string) {
  const css = readFileSync(new URL(file, import.meta.url), 'utf8');
  const body = css.trim().match(/^:root\s*\{([^{}]+)\}$/)?.[1];
  if (!body) throw new Error('Expected one root rule');
  const declarations = body.trim().split(/;\s*/);
  expect(declarations.pop()).toBe('');
  const result = new Map<string, string>();
  for (const line of declarations) {
    const [name, value, ...extra] = line.split(/:\s*/);
    expect(extra).toHaveLength(0);
    expect(result.has(name), name).toBe(false);
    result.set(name, value);
  }
  return result;
}

const layout = properties('./layout.css');
const dimensions = properties('./dimensions.css');
const property = (path: string) => '--ss-layout-' + path.replaceAll('/', '-');

it('checks 22 records with 11 direct references to literal spacing values', () => {
  const records = source.layout.records;
  expect(layout.size).toBe(22);
  expect([...layout.keys()].sort()).toEqual(records.map((r) => property(r.name)).sort());
  expect(records.filter((r) => r.aliasTarget)).toHaveLength(11);
  for (const { name, value, aliasTarget } of records) {
    const actual = layout.get(property(name));
    const literal = String(value) + (name === 'grid/columns' ? '' : 'px');
    if (aliasTarget) {
      const target = '--ss-' + aliasTarget.replaceAll('/', '-');
      expect(actual).toBe('var(' + target + ')');
      // A direct edge to a numeric literal rules out cycles and dangling references.
      expect(dimensions.get(target)).toBe(literal);
    } else expect(actual).toBe(literal);
  }
});

it('reconciles desktop reference widths and column arithmetic', () => {
  function measure(path: string) {
    const raw = layout.get(property(path));
    if (!raw) throw new Error(path);
    const target = /^var\((--ss-space-\d+)\)$/.exec(raw);
    return Number.parseFloat(target ? (dimensions.get(target[1]) ?? '') : raw);
  }
  const desktop = measure('desktop/width');
  const workspace = desktop - measure('sidebar/expanded-width');
  const padding = 2 * measure('dashboard/content-padding');
  const content = workspace - padding;
  const count = measure('grid/columns');
  expect(workspace).toBe(measure('dashboard/workspace-width'));
  expect(content).toBe(measure('dashboard/content-width'));
  expect(count * measure('dashboard/column-width') + (count - 1) * measure('grid/gutter')).toBe(
    content,
  );
  expect(desktop - 2 * measure('public/content-margin')).toBe(measure('public/max-content-width'));
  // Estimates assuming the same padding.
  const collapsed = desktop - measure('sidebar/collapsed-width');
  expect(collapsed).toBe(1368);
  expect(collapsed - padding).toBe(1304);
});
