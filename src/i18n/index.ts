import { useEffect, useState } from 'react';
import { es, type Dict } from './es';
import { en } from './en';

export type Locale = 'es' | 'en';
export type LanguageSetting = 'auto' | Locale;

const DICTS: Record<Locale, Dict> = { es, en };

let deviceLocale: Locale = 'es';
let setting: LanguageSetting = 'auto';
const listeners = new Set<() => void>();

/** Reads the phone language once. expo-localization is native; fall back to Spanish when it is missing. */
function detectDeviceLocale(): Locale {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Localization = require('expo-localization') as { getLocales?: () => { languageCode?: string | null }[] };
    const code = Localization.getLocales?.()[0]?.languageCode ?? 'es';
    return code.toLowerCase().startsWith('en') ? 'en' : 'es';
  } catch {
    return 'es';
  }
}
deviceLocale = detectDeviceLocale();

export function getLocale(): Locale {
  return setting === 'auto' ? deviceLocale : setting;
}

export function getLanguageSetting(): LanguageSetting {
  return setting;
}

/** Applies a stored or chosen language and re-renders every `useT()` subscriber. */
export function applyLanguageSetting(next: LanguageSetting): void {
  setting = next;
  listeners.forEach(l => l());
}

export function dict(locale: Locale = getLocale()): Dict {
  return DICTS[locale];
}

type PathValue<T, P extends string> = P extends `${infer K}.${infer R}`
  ? K extends keyof T ? PathValue<T[K], R> : never
  : P extends keyof T ? T[P] : never;

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : T[K] extends Record<string, unknown>
      ? Paths<T[K], `${Prefix}${K}.`>
      : never;
}[keyof T & string];

export type TKey = Paths<Dict>;

function lookup(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined), obj);
}

/** Translate a key like 'settings.title'; `{name}` placeholders are filled from params. */
export function t(key: TKey, params?: Record<string, string | number>, locale: Locale = getLocale()): string {
  const raw = lookup(DICTS[locale], key) ?? lookup(DICTS.es, key) ?? key;
  const text = String(raw);
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => (params[name] !== undefined ? String(params[name]) : `{${name}}`));
}

/** Strongly typed access to a sub-tree, e.g. `td('vault.status')`. */
export function td<P extends string>(path: P, locale: Locale = getLocale()): PathValue<Dict, P> {
  return (lookup(DICTS[locale], path) ?? lookup(DICTS.es, path)) as PathValue<Dict, P>;
}

/** React hook: returns `t` bound to the current locale and re-renders when it changes. */
export function useT() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force(n => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  const locale = getLocale();
  return {
    locale,
    t: (key: TKey, params?: Record<string, string | number>) => t(key, params, locale),
    td: <P extends string>(path: P) => td(path, locale),
  };
}

/** Test helper: every leaf of `es` must exist in `en` with the same type. */
export function missingKeys(a: unknown, b: unknown, prefix = ''): string[] {
  if (typeof a !== 'object' || a === null) return [];
  const out: string[] = [];
  for (const key of Object.keys(a as Record<string, unknown>)) {
    const av = (a as Record<string, unknown>)[key];
    const bv = (b as Record<string, unknown> | undefined)?.[key];
    if (bv === undefined || typeof av !== typeof bv) out.push(`${prefix}${key}`);
    else if (typeof av === 'object') out.push(...missingKeys(av, bv, `${prefix}${key}.`));
  }
  return out;
}
