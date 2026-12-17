import { it, expect, afterEach } from 'vitest';
import i18n from './setup';
import { messages } from './messages';
import { ui, numberText } from './ui';
afterEach(async () => {
  await i18n.changeLanguage('en');
});
it.each(['hi', 'bn'])(
  'has paired interface resources and preserves unknown copy in %s',
  async (lang) => {
    await i18n.changeLanguage(lang);
    const keys = (l: string) => Object.keys(i18n.getResourceBundle(l, 'translation')).sort();
    expect(keys('hi')).toEqual(keys('bn'));
    for (const [key, pair] of Object.entries(messages)) {
      const copy = ui(key);
      expect(copy, key).toMatch(lang === 'hi' ? /[\u0900-\u097f]/ : /[\u0980-\u09ff]/);
      expect(pair).toHaveLength(2);
    }
    expect(
      ui('Showing {{start}}–{{end}} of {{total}} {{noun}}', {
        start: '1',
        end: '3',
        total: '8',
        noun: ui('records'),
      }),
    ).not.toMatch(/Showing|{{/);
    expect(ui('Example: 7.9.invalid')).toBe('Example: 7.9.invalid');
    expect(numberText(42)).toBe(lang === 'hi' ? '४२' : '৪২');
  },
);
it('interpolates singular and plural removal warnings in English', () => {
  const key =
    'Remove {{total}} scans and their bookmarks from this session? This cannot be undone.';
  expect(ui(key, { total: 1, count: 1 })).toContain('1 scan and its bookmark');
  expect(ui(key, { total: 3, count: 3 })).toContain('3 scans and their bookmarks');
});
