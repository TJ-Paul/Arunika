import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { bn } from './bn';
import { en, type MessageKey } from './en';

import { localDigits } from './digits';
import { setRuntimeLanguage, type Language } from './runtime';

export type { Language };

const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { en, bn };
const STORAGE_KEY = 'arunika:v1:language';

interface LanguageState {
  language: Language;
  setLanguage: (l: Language) => void;
  /**
   * Translate a UI text key into the current language.
   * `{name}` placeholders are filled from `vars`; numbers are shown in Bangla
   * digits in Bangla mode.
   */
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

function initialLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  // Formatters outside React (dates, money, labels) read this during render.
  setRuntimeLanguage(language);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      /* preference just won't persist */
    }
  }, [language]);

  const t = (key: MessageKey, vars?: Record<string, string | number>) => {
    let text = DICTIONARIES[language][key];
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.split(`{${k}}`).join(typeof v === 'number' ? localDigits(v, language) : v);
      }
    }
    return text;
  };
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageState {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}
