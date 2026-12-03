import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { bn } from './bn';
import { en, type MessageKey } from './en';

export type Language = 'en' | 'bn';

const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { en, bn };
const STORAGE_KEY = 'arunika:v1:language';

interface LanguageState {
  language: Language;
  setLanguage: (l: Language) => void;
  /** Translate a UI text key into the current language. */
  t: (key: MessageKey) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

function initialLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'bn' ? 'bn' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      /* preference just won't persist */
    }
  }, [language]);

  const t = (key: MessageKey) => DICTIONARIES[language][key];
  return <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageState {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}
