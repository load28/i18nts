import { createContext, createElement, type ReactNode, useContext, useMemo } from 'react';
import type { I18n } from './create-i18n.js';
import type { MessagesOf } from './types.js';

export interface I18nProviderProps<L extends string> {
  locale: L;
  children?: ReactNode;
}

export interface I18nReact<S, L extends string> {
  /** Publishes the active locale. The dictionary is derived here, never passed in. */
  I18nProvider: (props: I18nProviderProps<L>) => ReactNode;
  /** The message view for the active locale. */
  useT: () => MessagesOf<S>;
  /** The active locale — useful for `Intl` formatting alongside messages. */
  useLocale: () => L;
}

/**
 * Binds an i18n instance to React. Call once per app and export the results, so
 * call sites never restate the schema generic.
 *
 * The provider takes a locale rather than a dictionary: dictionaries contain
 * functions, so keeping them out of props keeps them out of anything serialised
 * across an SSR boundary.
 *
 * @example
 * ```ts
 * export const { I18nProvider, useT, useLocale } = createI18nReact(i18n);
 * ```
 */
export function createI18nReact<S, L extends string>(i18n: I18n<S, L>): I18nReact<S, L> {
  const I18nContext = createContext<{ locale: L; dictionary: MessagesOf<S> } | null>(null);
  // Bound once per binding — constant for the life of the provider.
  const { getDictionary } = i18n;

  function useI18n() {
    const state = useContext(I18nContext);
    if (!state) throw new Error('[i18nts] useT/useLocale must be called inside <I18nProvider>');
    return state;
  }

  return {
    I18nProvider({ locale, children }: I18nProviderProps<L>) {
      const value = useMemo(() => ({ locale, dictionary: getDictionary(locale) }), [locale, getDictionary]);
      return createElement(I18nContext.Provider, { value }, children);
    },
    useT: () => useI18n().dictionary,
    useLocale: () => useI18n().locale,
  };
}
