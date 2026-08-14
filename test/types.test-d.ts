/**
 * Compile-time test suite. It has no runtime assertions — `bun run typecheck` is
 * the test run. Every `@ts-expect-error` is a negative case: if the library stops
 * rejecting that code, typecheck fails.
 */
import {
  createI18n,
  defineMessages,
  type InferLocale,
  type InferMessages,
  type MessagesOf,
  type Msg,
  msg,
  type TextsOf,
} from '../src';
import { createI18nReact } from '../src/react';
import { en, i18n, ko, type MessageSchema } from './fixtures';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

interface Schema {
  brand: Msg;
  greeting: Msg<'name'>;
  duration: Msg<'hour' | 'min'>;
  nested: { deep: Msg<'value'> };
}

// ---------------------------------------------------------------------------
// Derived views
// ---------------------------------------------------------------------------

export type DerivedViewAssertions = [
  Expect<Equal<TextsOf<Schema>['brand'], string>>,
  Expect<Equal<MessagesOf<Schema>['brand'], string>>,
  Expect<
    Equal<
      MessagesOf<Schema>['duration'],
      (params: { readonly hour: string | number; readonly min: string | number }) => string
    >
  >,
  Expect<Equal<keyof MessagesOf<Schema>['nested'], 'deep'>>,
];

// ---------------------------------------------------------------------------
// defineMessages — accepted shapes
// ---------------------------------------------------------------------------

defineMessages<Schema>()({
  brand: 'Brand',
  greeting: ({ name }) => msg`Hi ${name}`,
  // Param order in the template is free; only the set has to match.
  duration: ({ hour, min }) => msg`${min}m past ${hour}h`,
  nested: { deep: ({ value }) => msg`${value}` },
});

// ---------------------------------------------------------------------------
// defineMessages — rejected shapes
// ---------------------------------------------------------------------------

// @ts-expect-error the `nested` branch is missing
defineMessages<Schema>()({
  brand: 'Brand',
  greeting: ({ name }) => msg`Hi ${name}`,
  duration: ({ hour, min }) => msg`${hour}h ${min}m`,
});

defineMessages<Schema>()({
  brand: 'Brand',
  greeting: ({ name }) => msg`Hi ${name}`,
  // @ts-expect-error a parameterised message cannot be a plain string
  duration: 'two hours',
  nested: { deep: ({ value }) => msg`${value}` },
});

defineMessages<Schema>()({
  // @ts-expect-error a param-free message cannot be a function
  brand: () => msg`Brand`,
  greeting: ({ name }) => msg`Hi ${name}`,
  duration: ({ hour, min }) => msg`${hour}h ${min}m`,
  nested: { deep: ({ value }) => msg`${value}` },
});

defineMessages<Schema>()({
  brand: 'Brand',
  greeting: ({ name }) => msg`Hi ${name}`,
  // @ts-expect-error `min` is declared but never interpolated
  duration: ({ hour }) => msg`${hour}h`,
  nested: { deep: ({ value }) => msg`${value}` },
});

defineMessages<Schema>()({
  brand: 'Brand',
  greeting: ({ name }) => msg`Hi ${name}`,
  duration: ({ hour, min }) => msg`${hour}h ${min}m`,
  nested: { deep: ({ value }) => msg`${value}` },
  // @ts-expect-error `extra` is not in the schema
  extra: 'nope',
});

defineMessages<Schema>()({
  brand: 'Brand',
  greeting: ({ name }) => msg`Hi ${name}`,
  duration: ({ hour, min }) => msg`${hour}h ${min}m`,
  // @ts-expect-error `alsoDeep` is not in the nested branch of the schema
  nested: { deep: ({ value }) => msg`${value}`, alsoDeep: 'nope' },
});

defineMessages<Schema>()({
  brand: 'Brand',
  // @ts-expect-error interpolating nothing proves the declared param went unused
  greeting: () => msg`Hi there`,
  duration: ({ hour, min }) => msg`${hour}h ${min}m`,
  nested: { deep: ({ value }) => msg`${value}` },
});

// ---------------------------------------------------------------------------
// createI18n
// ---------------------------------------------------------------------------

export type InstanceAssertions = [
  Expect<Equal<InferLocale<typeof i18n>, 'ko' | 'en'>>,
  Expect<Equal<InferMessages<typeof i18n>, MessagesOf<MessageSchema>>>,
];

// @ts-expect-error 'fr' is not a configured locale
i18n.getDictionary('fr');

// @ts-expect-error `min` is required by the schema
i18n.getDictionary('ko').common.duration.hoursMinutes({ hour: 2 });

// @ts-expect-error `seconds` is not a declared param
i18n.getDictionary('ko').common.duration.minutes({ min: 1, seconds: 30 });

// @ts-expect-error a param-free message is a string, not callable
i18n.getDictionary('ko').common.brand();

// @ts-expect-error `missing` is not a key of the schema
i18n.getDictionary('ko').common.missing;

createI18n<MessageSchema>()({
  locales: ['ko', 'en'],
  // @ts-expect-error the default must be one of the configured locales
  defaultLocale: 'fr',
  dictionaries: { ko, en },
});

createI18n<MessageSchema>()({
  locales: ['ko', 'en'],
  defaultLocale: 'ko',
  // @ts-expect-error every configured locale needs a dictionary
  dictionaries: { ko },
});

createI18n<MessageSchema>()({
  locales: ['ko'],
  defaultLocale: 'ko',
  // @ts-expect-error 'en' is not a configured locale
  dictionaries: { ko, en },
});

// A value narrowed by `isLocale` is usable where the locale union is required.
function readLocaleFromCookie(value: unknown) {
  if (i18n.isLocale(value)) i18n.getDictionary(value);
}
readLocaleFromCookie('ko');

// ---------------------------------------------------------------------------
// React binding
// ---------------------------------------------------------------------------

const { useT, useLocale } = createI18nReact(i18n);

export type ReactBindingAssertions = [
  Expect<Equal<ReturnType<typeof useT>, MessagesOf<MessageSchema>>>,
  Expect<Equal<ReturnType<typeof useLocale>, 'ko' | 'en'>>,
];

// A screen-owned helper can take the message view without restating the schema.
function progressLabel(t: InferMessages<typeof i18n>) {
  return t.projects.progress({ done: 3, total: 8 });
}
progressLabel(i18n.getDictionary('en'));
