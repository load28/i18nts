/**
 * Consumer-side type check against the *published* declarations, resolved through
 * the package `exports` map under `node16` resolution. This file is never run — if
 * it compiles, an ESM TypeScript project can consume the package.
 */
import { createI18n, defineMessages, type InferMessages, type Msg, msg } from 'i18nts';
import { createI18nReact } from 'i18nts/react';

interface MessageSchema {
  brand: Msg;
  duration: Msg<'min'>;
  nested: { progress: Msg<'done' | 'total'> };
}

const en = defineMessages<MessageSchema>()({
  brand: 'TooDay',
  duration: ({ min }) => msg`${min}m`,
  nested: { progress: ({ done, total }) => msg`${done}/${total}` },
});

const i18n = createI18n<MessageSchema>()({
  locales: ['en'],
  defaultLocale: 'en',
  dictionaries: { en },
});

const { useT } = createI18nReact(i18n);

export function formatLabel(t: InferMessages<typeof i18n>): string {
  return `${t.brand} ${t.duration({ min: 30 })} ${t.nested.progress({ done: 1, total: 2 })}`;
}

export function useLabel(): string {
  return formatLabel(useT());
}

// @ts-expect-error the published declarations still enforce the param contract
i18n.getDictionary('en').nested.progress({ done: 1 });
