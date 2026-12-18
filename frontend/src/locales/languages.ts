import type { Language } from '../services/contracts';
export const languageNames: Record<Language, string> = {
  en: 'English',
  hi: 'Hindi',
  bn: 'Bengali',
};
export const languages = Object.keys(languageNames) as Language[];
export function languageLabel(value: string) {
  return Object.hasOwn(languageNames, value) ? languageNames[value as Language] : value;
}
