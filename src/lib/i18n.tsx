import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager } from 'react-native';
import { fr } from './fr';
import { ar } from './ar';
import { storage } from './storage';

/**
 * English, French and Arabic. Texts are written in English and looked up in
 * the French or Arabic dictionary (keyed by the English text), like the
 * desktop app. Arabic is laid out right-to-left by the screens themselves
 * (see `useLayout`), so switching needs no restart.
 */

export type Lang = 'en' | 'fr' | 'ar';
export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
];
const DICTIONARIES: Record<Lang, Record<string, string>> = { en: {}, fr, ar };
const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN' };
const KEY = 'language';

// the screens mirror themselves; the system must not mirror them again
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

let current: Lang = 'en';
export const getLanguage = () => current;

/** The text in the current language; {name} placeholders are filled in. */
export const t = (text: string, values?: Record<string, string | number>) => {
  const template = DICTIONARIES[current][text] ?? text;
  return values ? template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`)) : template;
};
export const tn = (n: number, one: string, many: string, values?: Record<string, string | number>) =>
  t(n === 1 ? one : many, { n, ...values });

const asDate = (date: string | Date) => (typeof date === 'string' ? new Date(date.length === 10 ? `${date}T00:00:00` : date) : date);
/** Keeps a time range like "08:00–09:00" in order inside right-to-left text. */
export const ltr = (text: string) => `\u2066${text}\u2069`;

/** "Mon 16 Nov" */
export const shortDate = (date: string | Date) =>
  asDate(date).toLocaleDateString(LOCALES[current], { weekday: 'short', day: 'numeric', month: 'short' });
/** "Monday" */
export const dayName = (date: string | Date) => asDate(date).toLocaleDateString(LOCALES[current], { weekday: 'long' });
/** "16 Nov, 08:05" */
export const dateTime = (date: string | Date) =>
  asDate(date).toLocaleString(LOCALES[current], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

type Ctx = { lang: Lang; setLang: (lang: Lang) => void; ready: boolean };
const LanguageContext = createContext<Ctx>({ lang: 'en', setLang: () => undefined, ready: false });

/** Holds the language; changing it redraws the whole app in it. */
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(current);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    storage.get(KEY).then((saved) => {
      if (saved === 'en' || saved === 'fr' || saved === 'ar') {
        current = saved;
        setLangState(saved);
      }
      setReady(true);
    });
  }, []);

  const setLang = useCallback((next: Lang) => {
    current = next;
    setLangState(next);
    storage.set(KEY, next);
  }, []);

  const value = useMemo(() => ({ lang, setLang, ready }), [lang, setLang, ready]);
  // keyed on the language: every screen draws again with the new texts
  return (
    <LanguageContext.Provider value={value}>
      <React.Fragment key={lang}>{children}</React.Fragment>
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

/** Layout helpers that follow the reading direction. */
export const useLayout = () => {
  const { lang } = useLanguage();
  const rtl = lang === 'ar';
  return {
    rtl,
    /** a horizontal row in reading order */
    row: (rtl ? 'row-reverse' : 'row') as 'row' | 'row-reverse',
    /** text aligned to the start of the line */
    start: (rtl ? 'right' : 'left') as 'left' | 'right',
    /** the start side for margins: marginStart is not mirrored by us */
    writingDirection: (rtl ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
  };
};
