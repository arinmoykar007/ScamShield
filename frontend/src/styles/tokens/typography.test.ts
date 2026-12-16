/// <reference types="node" />
// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import source from '../../../../docs/design-system/DESIGN_TOKENS.json';

it('matches all 21 source styles including tracking in em', () => {
  const css = readFileSync(new URL('./typography.css', import.meta.url), 'utf8');
  const entries = css
    .trim()
    .match(/^:root\s*\{([^{}]+)\}$/)?.[1]
    .trim()
    .split(/;\s*/);

  const expected = source.typography.styles.flatMap((style) => {
    const path = style.name
      .replace(/^ScamShield\//, '')
      .replace(/(?<=[a-z])(?=[A-Z])/g, '-')
      .replaceAll('/', '-')
      .toLowerCase();
    const prefix = '--ss-type-' + path;
    return [
      prefix + "-family: '" + style.fontFamily + "'",
      prefix + '-weight: ' + style.fontWeight,
      prefix + '-size: ' + style.fontSize + 'px',
      prefix + '-line-height: ' + style.lineHeight + 'px',
      prefix + '-tracking: ' + style.letterSpacing / 100 + 'em',
    ];
  });
  expect(expected).toHaveLength(105);
  expect(new Set(expected.map((line) => line.split(':')[0])).size).toBe(expected.length);
  expect(entries).toBeDefined();
  expect(entries?.pop()).toBe('');
  expect(entries?.sort()).toEqual(expected.sort());
});

const sheet = new URL('../fonts.css', import.meta.url);
const fonts = readFileSync(sheet, 'utf8');
const faces = [...fonts.matchAll(/@font-face\s*\{([^{}]+)\}/g)];
it('declares only three local faces', () => {
  expect(faces).toHaveLength(3);
  expect(fonts).not.toMatch(/https?:|@import/);
});

it.each([
  [
    'Inter',
    'inter-latin.woff2',
    '400 700',
    'en',
    'body-default',
    '7607354f1c7c3affaa83d5efbc70b35528d5f4a9d2976f5537c21a5ffc9caa90',
  ],
  [
    'Noto Sans Devanagari',
    'notosansdevanagari-devanagari.woff2',
    '400',
    'hi',
    'multilingual-hindi-body',
    '86ccf20951dea41b65d1e9d6df6822dbaa87457211b98c7e1f96625bb6c72b97',
  ],
  [
    'Noto Sans Bengali',
    'notosansbengali-bengali.woff2',
    '400',
    'bn',
    'multilingual-bengali-body',
    'adb805ae2eb639cc5d7276ee0e3798a8092fbfe02a6e5a0e19d82587680b528c',
  ],
])('uses the verified local subset for %s', (family, file, weight, language, role, digest) => {
  const face = faces.find(([, rules]) => rules.includes("font-family: '" + family + "';"))?.[1];
  const path = '../assets/fonts/' + file;
  expect(face).toContain("src: url('" + path + "') format('woff2');");
  expect(face).toContain('font-weight: ' + weight + ';');
  expect(face).toContain('font-display: swap;');
  expect(face).toContain('font-style: normal;');
  const bytes = readFileSync(new URL(path, sheet));
  expect(bytes.toString('ascii', 0, 4)).toBe('wOF2');
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(digest);
  expect(fonts.replace(/\s+/g, ' ')).toContain(
    ':where([lang]:lang(' +
      language +
      ')) { font-family: var(--ss-type-' +
      role +
      '-family), sans-serif; }',
  );
});
