import i18n from './setup';
/** Translate display copy only. Domain values and form input remain unchanged. */
export function ui(value: string, values?: Record<string, string | number>) {
  if (!value || !i18n.isInitialized || (i18n.language === 'en' && !values)) return value;
  return i18n.t(value, { ...values, defaultValue: value, keySeparator: false, nsSeparator: false });
}
export function numberText(n: number) {
  return i18n.language === 'hi' || i18n.language === 'bn'
    ? n.toLocaleString(i18n.language === 'hi' ? 'hi-IN-u-nu-deva' : 'bn-IN')
    : String(n);
}
