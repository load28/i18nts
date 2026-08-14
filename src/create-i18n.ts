import { matchLocale } from './locale.js';
import type { MessagesOf, TextsOf } from './types.js';

export interface I18nConfig<S, L extends string> {
  /** Every locale the app ships. The `L` union is inferred from this list. */
  readonly locales: readonly L[];
  /** Used when a preference matches nothing. Must be one of `locales`. */
  readonly defaultLocale: NoInfer<L>;
  /** One dictionary per locale — missing or unknown locales are compile errors. */
  readonly dictionaries: { readonly [K in L]: TextsOf<S> };
}

export interface I18n<S, L extends string> {
  readonly locales: readonly L[];
  readonly defaultLocale: L;
  /**
   * The message view for a locale. Dictionaries hold functions, so this is never
   * safe to serialise — resolve the locale on the server, call this at render time.
   */
  getDictionary(locale: L): MessagesOf<S>;
  /** Best supported locale for an `Accept-Language` header or `navigator.language`. */
  resolveLocale(preference: string | null | undefined): L;
  /** Narrows an untrusted value (cookie, route param) to a supported locale. */
  isLocale(value: unknown): value is L;
}

/**
 * Ties a schema to its locale dictionaries. Curried so the schema is given
 * explicitly while the locale union stays inferred from `locales`.
 *
 * @example
 * ```ts
 * export const i18n = createI18n<MessageSchema>()({
 *   locales: ['ko', 'en'],
 *   defaultLocale: 'ko',
 *   dictionaries: { ko, en },
 * });
 *
 * i18n.getDictionary('ko').common.duration.minutes({ min: 30 });
 * ```
 */
export function createI18n<S>() {
  return <const L extends string>(config: I18nConfig<S, L>): I18n<S, L> => {
    const locales = [...config.locales];
    const supported = new Set<string>(locales);

    // The one cast in the library: the authoring view and the consuming view are
    // the same objects, differing only in how a message function's return value is
    // typed. Keeping it here is what frees call sites from ever casting.
    const dictionaries = config.dictionaries as unknown as { readonly [K in L]: MessagesOf<S> };

    return {
      locales,
      defaultLocale: config.defaultLocale,
      getDictionary: (locale) => dictionaries[locale],
      resolveLocale: (preference) => matchLocale(preference, locales, config.defaultLocale),
      isLocale: (value): value is L => typeof value === 'string' && supported.has(value),
    };
  };
}

/** The message view of an i18n instance — what `useT()` returns. */
export type InferMessages<T extends { getDictionary: (locale: never) => unknown }> = ReturnType<T['getDictionary']>;

/** The locale union of an i18n instance. */
export type InferLocale<T extends { defaultLocale: string }> = T['defaultLocale'];
