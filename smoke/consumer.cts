/**
 * Same check for a CommonJS TypeScript project: `node16` resolution picks the
 * `require` condition, so this compiles against `dist/*.d.cts`.
 */
import { createI18n, defineMessages, type Msg, msg } from 'i18nts';

interface MessageSchema {
  brand: Msg;
  duration: Msg<'min'>;
}

const en = defineMessages<MessageSchema>()({
  brand: 'TooDay',
  duration: ({ min }) => msg`${min}m`,
});

const i18n = createI18n<MessageSchema>()({
  locales: ['en'],
  defaultLocale: 'en',
  dictionaries: { en },
});

export const label: string = i18n.getDictionary('en').duration({ min: 30 });

// @ts-expect-error 'fr' is not a configured locale
i18n.getDictionary('fr');
