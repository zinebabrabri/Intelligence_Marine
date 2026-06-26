import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { fr } from "./fr";

type Locale = "fr" | "en";

type TranslationValue = string | string[] | Record<string, unknown> | { title: string; desc: string }[];

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (path: string, params?: Record<string, string | number>) => string;
  tArray: (path: string) => string[];
}

const I18nContext = createContext<I18nContextType | null>(null);

const translations: Record<Locale, Record<string, unknown>> = {
  fr: fr as unknown as Record<string, unknown>,
  en: {} as Record<string, unknown>,
};

function resolve(obj: Record<string, unknown>, path: string): TranslationValue | undefined {
  const keys = path.split(".");
  let current: unknown = obj;
  for (const key of keys) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  if (typeof current === "string") return current;
  if (Array.isArray(current)) return current as unknown as TranslationValue;
  if (current != null && typeof current === "object") return current as Record<string, unknown>;
  return undefined;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>("fr");

  const t = useCallback(
    (path: string, params?: Record<string, string | number>): string => {
      const dict = translations[locale] ?? translations.fr;
      let value = resolve(dict as Record<string, unknown>, path);
      if (value === undefined) {
        value = resolve(translations.fr as Record<string, unknown>, path);
      }
      if (typeof value !== "string") return path;
      if (params) {
        return Object.entries(params).reduce(
          (acc, [key, val]) => acc.replace(`{${key}}`, String(val)),
          value,
        );
      }
      return value;
    },
    [locale],
  );

  const tArray = useCallback(
    (path: string): string[] => {
      const dict = translations[locale] ?? translations.fr;
      const value = resolve(dict as Record<string, unknown>, path);
      if (Array.isArray(value)) return value as string[];
      const fallback = resolve(translations.fr as Record<string, unknown>, path);
      if (Array.isArray(fallback)) return fallback as string[];
      return [];
    },
    [locale],
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, tArray }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
