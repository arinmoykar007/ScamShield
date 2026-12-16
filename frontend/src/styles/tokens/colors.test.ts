/// <reference types="node" />
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Colour = { name: string; hex: string };
type Semantic = Colour & { aliasTarget: string };

const source = new URL('../../../../docs/design-system/DESIGN_TOKENS.json', import.meta.url);
const { colors }: { colors: { primitives: Colour[]; semantic: Semantic[] } } = JSON.parse(
  readFileSync(source, 'utf8'),
);
const css = readFileSync(new URL('./colors.css', import.meta.url), 'utf8');
const property = (name: string) => '--ss-color-' + name.replaceAll('/', '-');

// Keep literals and direct references distinct. Reject duplicates before storing a value.
function parsePalette(input: string) {
  const clean = input.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const root = /^\s*:root\s*\{([^{}]*)\}\s*$/.exec(clean);
  if (!root) throw new Error('Expected exactly one :root rule');

  const declarations = new Map<string, string>();
  const entries = root[1].split(';');
  if (entries.pop()?.trim()) throw new Error('Missing final semicolon');

  const declaration =
    /^\s*(--ss-color-[a-z0-9-]+)\s*:\s*(#[0-9A-F]{6}|var\(--ss-color-[a-z0-9-]+\))\s*$/;
  for (const entry of entries) {
    const match = declaration.exec(entry);
    if (!match) throw new Error('Invalid colour declaration: ' + entry.trim());
    const [, name, value] = match;
    if (declarations.has(name)) throw new Error('Duplicate property: ' + name);
    declarations.set(name, value);
  }
  return declarations;
}

function resolvePrimitive(palette: Map<string, string>, key: string) {
  const visited = new Set<string>();
  while (!visited.has(key)) {
    visited.add(key);
    const value = palette.get(key);
    if (!value) throw new Error('Unresolved colour: ' + key);
    if (value.startsWith('#')) return { key, value };
    key = value.slice(4, -1); // The parser accepts only a single var() target.
  }
  throw new Error('Circular colour reference: ' + [...visited, key].join(' -> '));
}

function comparePrimitives(actual: Map<string, string>, expected: Colour[]) {
  for (const { name, hex } of expected) {
    const key = property(name);
    if (!actual.has(key)) throw new Error('Missing property: ' + key);
    if (!actual.get(key)?.startsWith('#')) throw new Error('Invalid primitive: ' + key);
    expect(actual.get(key), key).toBe(hex);
  }
  const names = new Set(expected.map(({ name }) => property(name)));
  for (const key of actual.keys()) {
    if (!names.has(key)) throw new Error('Unexpected property: ' + key);
  }
}

const palette = parsePalette(css);
const literals = new Map([...palette].filter(([, value]) => value.startsWith('#')));

describe('verified primitive colours', () => {
  it('maps 32 source names to 32 distinct properties', () => {
    expect(colors.primitives).toHaveLength(32);
    expect(new Set(colors.primitives.map(({ name }) => property(name))).size).toBe(32);
    for (const { hex } of colors.primitives) expect(hex).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('matches every protected value and contains no additional declarations', () => {
    expect(literals.size).toBe(32);
    comparePrimitives(literals, colors.primitives);
  });

  it('keeps semantic roles out of the literal palette', () => {
    expect(colors.semantic).toHaveLength(55);
    for (const { name } of colors.semantic) expect(literals.has(property(name))).toBe(false);
  });
});

describe('palette validation fixtures', () => {
  const sample = [{ name: 'blue/600', hex: '#2563EB' }];
  const line = '--ss-color-blue-600: #2563EB;';

  it.each([
    ['duplicate', line + line, /Duplicate/],
    ['override', line + '--ss-color-blue-600: #FFFFFF;', /Duplicate/],
    ['missing', '/* ' + line + ' */', /Missing property/],
    ['extra', line + '--ss-color-blue-500: #3B82F6;', /Unexpected/],
    ['short hex', '--ss-color-blue-600: #FFF;', /Invalid/],
    ['incorrect case', '--ss-color-blue-600: #2563eb;', /Invalid/],
    ['alias', '--ss-color-blue-600: var(--ss-color-blue-500);', /Invalid/],
    ['unterminated', line.slice(0, -1), /semicolon/],
    ['second rule', line + '} :root {' + line, /one :root/],
  ] as const)('rejects %s', (_, body, error) => {
    expect(() => comparePrimitives(parsePalette(':root {' + body + '}'), sample)).toThrow(error);
  });
});

describe('semantic colours', () => {
  it('contains exactly the 87 unique source properties, including 55 aliases', () => {
    const names = [...colors.primitives, ...colors.semantic].map(({ name }) => property(name));
    expect(new Set(names).size).toBe(87);
    expect([...palette.keys()].sort()).toEqual(names.sort());
    expect(palette.size - literals.size).toBe(55);
  });

  it('preserves every direct target, including intermediate semantic roles', () => {
    for (const { name, aliasTarget } of colors.semantic) {
      expect(palette.get(property(name)), name).toBe(`var(${property(aliasTarget)})`);
    }
  });

  it('resolves each alias to the source primitive and its exact HEX value', () => {
    const targets = new Map(colors.semantic.map(({ name, aliasTarget }) => [name, aliasTarget]));
    for (const { name, hex, aliasTarget } of colors.semantic) {
      // The protected source has direct aliases and two paths with one intermediate role.
      const primitive = targets.get(aliasTarget) ?? aliasTarget;
      expect(resolvePrimitive(palette, property(name)), name).toEqual({
        key: property(primitive),
        value: hex,
      });
    }
  });

  it.each([
    ['unresolved', '', /Unresolved/],
    ['circular', '--ss-color-b: var(--ss-color-a);', /Circular/],
    ['duplicate', '--ss-color-a: var(--ss-color-b);', /Duplicate/],
    ['fallback', '--ss-color-b: var(--ss-color-c, #FFFFFF);', /Invalid/],
  ] as const)('rejects a %s reference', (_, declaration, error) => {
    const input = ':root { --ss-color-a: var(--ss-color-b); ' + declaration + '}';
    expect(() => resolvePrimitive(parsePalette(input), '--ss-color-a')).toThrow(error);
  });
});
