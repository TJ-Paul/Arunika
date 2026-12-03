/**
 * The current UI language for plain functions (formatters, label helpers) that
 * are called during render but can't use React hooks. LanguageProvider keeps
 * it in sync; components re-render on a language change because they read
 * `useLanguage()`, so these helpers always see the right value.
 */
export type Language = 'en' | 'bn';

let current: Language = 'bn';

export const getLanguage = (): Language => current;
export const setRuntimeLanguage = (l: Language) => {
  current = l;
};

/** Locale for Intl formatters: Bangla gives Bangla digits and month names. */
export const locale = () => (current === 'bn' ? 'bn-BD' : 'en-GB');

/** Picks the text for the current language from an { en, bn } pair. */
export const pick = (text: { en: string; bn: string }) => text[current];
