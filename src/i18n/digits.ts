import type { Language } from './LanguageContext';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** Shows a number in Bangla digits when the UI is in Bangla. */
export function localDigits(value: number | string, language: Language): string {
  const text = String(value);
  return language === 'bn' ? text.replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : text;
}
