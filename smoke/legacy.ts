/**
 * Consumer type check under legacy `moduleResolution: node10`, which ignores the
 * `exports` map entirely. Proves the `main`/`types` fields and the `react/`
 * directory stub keep older TypeScript setups working.
 */
import { createI18n, defineMessages, type Msg, msg } from 'i18nts';
import { createI18nReact } from 'i18nts/react';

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

export const { useT } = createI18nReact(i18n);
export const label: string = i18n.getDictionary('en').duration({ min: 30 });

// @ts-expect-error `min` is required by the schema
i18n.getDictionary('en').duration({});
