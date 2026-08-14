# i18nts

**English** · [한국어](./README.ko.md)

Type-safe, schema-first internationalization for TypeScript. No runtime dependencies, no
build step, no message extraction — just a schema, one dictionary per locale, and a
chainable `t` whose autocompletion and function params come from the schema.

```ts
t.today.hero.remaining({ count: 3 });
//        ^ autocompletes    ^ inferred from the schema, required
```

The compiler enforces the whole contract: a missing key, an extra key, a message declared
with params but written as a plain string, or a template that forgets to interpolate one
of its declared params are all compile errors — in the dictionary, at the offending line.

## Install

```sh
bun add i18nts     # npm i i18nts / pnpm add i18nts / yarn add i18nts
```

Ships ESM and CJS with declarations for both. Works under `bundler`, `node16`/`nodenext`,
and legacy `node10` module resolution. React is an optional peer, needed only for
`i18nts/react`. Requires TypeScript 5.4 or newer.

## Quick start

### 1. Declare the schema

One file owns the structure and the param contract for every message. Locales derive from
it — they never redeclare it.

```ts
// messages/schema.ts
import type { Msg } from 'i18nts';

export interface MessageSchema {
  common: {
    brand: Msg;
    duration: {
      minutes: Msg<'min'>;
      hoursMinutes: Msg<'hour' | 'min'>;
    };
  };
  today: {
    // '오늘 · 5월 3일 토요일'
    hero: Msg<'date'>;
    empty: Msg;
  };
}
```

`Msg` is a message with no params. `Msg<'min'>` requires a `min` param. `Msg<'a' | 'b'>`
requires both.

### 2. Write a dictionary per locale

Param-free messages are plain strings. Parameterised ones are functions built with the
`msg` tagged template.

```ts
// messages/ko.ts
import { defineMessages, msg } from 'i18nts';
import type { MessageSchema } from './schema';

export const ko = defineMessages<MessageSchema>()({
  common: {
    brand: 'TooDay',
    duration: {
      minutes: ({ min }) => msg`${min}분`,
      hoursMinutes: ({ hour, min }) => msg`${hour}시간 ${min}분`,
    },
  },
  today: {
    hero: ({ date }) => msg`오늘 · ${date}`,
    empty: '이 날에는 일정이 없어요',
  },
});
```

`defineMessages` is identity at runtime — every guarantee it gives is a type-level one.

### 3. Create the instance

```ts
// messages/index.ts
import { createI18n } from 'i18nts';
import type { MessageSchema } from './schema';
import { en } from './en';
import { ko } from './ko';

export const i18n = createI18n<MessageSchema>()({
  locales: ['ko', 'en'],
  defaultLocale: 'ko',
  dictionaries: { ko, en },
});
```

The locale union is inferred from `locales`, so a typo in `defaultLocale`, a missing
dictionary, or a dictionary for an unlisted locale are all compile errors.

### 4. Use it

```ts
const t = i18n.getDictionary(i18n.resolveLocale(request.headers.get('Accept-Language')));

t.common.brand; // 'TooDay'
t.common.duration.hoursMinutes({ hour: 2, min: 30 }); // '2시간 30분'
```

## React

`createI18nReact` binds an instance to React once. Call sites never restate the schema
generic.

```ts
// messages/react.ts
import { createI18nReact } from 'i18nts/react';
import { i18n } from './index';

export const { I18nProvider, useT, useLocale } = createI18nReact(i18n);
```

```tsx
function App({ locale }: { locale: Locale }) {
  return (
    <I18nProvider locale={locale}>
      <TodayScreen />
    </I18nProvider>
  );
}

function TodayScreen() {
  const t = useT();
  const locale = useLocale();
  return <h1>{t.today.hero({ date: formatDate(date, locale) })}</h1>;
}
```

The provider takes a **locale**, not a dictionary. Dictionaries hold functions, so keeping
them out of props keeps them out of anything serialised across an SSR boundary — resolve
the locale in your server loader, pass just that, and let the provider pick the dictionary
at render time.

`useT` and `useLocale` throw a named error when called outside the provider.

## Locale resolution

`resolveLocale` accepts an `Accept-Language` header or a bare `navigator.language`.

```ts
i18n.resolveLocale('en-US,ko;q=0.8'); // 'en'  — exact language, region stripped
i18n.resolveLocale('ko;q=0.2, en;q=0.9'); // 'en'  — quality beats header order
i18n.resolveLocale('fr'); // 'ko'  — falls back to defaultLocale
i18n.resolveLocale(null); // 'ko'
```

Matching is case-insensitive and tried per tag in two passes: an exact tag match first
(so `zh-Hans` beats a plain `zh`), then a primary-subtag match (so `ko-KR` finds `ko`).
Tags sent with `q=0` are dropped, and `*` resolves to the default.

`isLocale` narrows an untrusted value — a cookie, a route param — to the locale union:

```ts
const preferred = i18n.isLocale(cookie) ? cookie : i18n.defaultLocale;
```

## What the compiler catches

Given `brand: Msg` and `duration: Msg<'hour' | 'min'>`:

```ts
defineMessages<MessageSchema>()({
  duration: ({ hour, min }) => msg`${hour}h ${min}m`,      // ok
  duration: ({ hour, min }) => msg`${min}m past ${hour}h`, // ok — order is free
  duration: 'two hours',                 // error: a parameterised message is not a string
  duration: ({ hour }) => msg`${hour}h`, // error: `min` is declared but never interpolated
  brand: () => msg`TooDay`,              // error: a param-free message is not a function
  durtion: ({ hour, min }) => msg`…`,    // error: excess key, at any nesting level
  // error: missing key, when a schema key has no entry at all
});

t.common.duration({ hour: 2 }); // error: `min` is required
t.common.duration({ hour: 2, min: 30, sec: 0 }); // error: `sec` is not a declared param
t.common.brand(); // error: a param-free message is a string, not callable
i18n.getDictionary('fr'); // error: 'fr' is not a configured locale
```

The interpolation check is what makes translations safe to hand off: a translator can
reword or reorder a message freely, but cannot silently drop a value the code passes in.

## API

### `createI18n<Schema>()(config)`

| Config | |
| --- | --- |
| `locales` | every locale you ship; the locale union is inferred from this |
| `defaultLocale` | used when nothing matches; must be one of `locales` |
| `dictionaries` | one per locale, exactly |

Returns `I18n<Schema, Locale>`:

| Member | |
| --- | --- |
| `locales` | the configured list (a copy) |
| `defaultLocale` | the configured default |
| `getDictionary(locale)` | the message view for that locale |
| `resolveLocale(preference)` | best supported locale for a preference string |
| `isLocale(value)` | type guard narrowing `unknown` to the locale union |

### `defineMessages<Schema>()(texts)`

Builds and validates one locale's dictionary. Identity at runtime.

### ``msg`...` ``

Tagged template for a parameterised message. Records which params it interpolated so the
schema check can reject a template that skips one.

### `createI18nReact(i18n)` — from `i18nts/react`

Returns `{ I18nProvider, useT, useLocale }` bound to that instance.

### Types

| | |
| --- | --- |
| `Msg<P>` | declares a message slot in a schema |
| `MessagesOf<Schema>` | the consuming view — what `t` looks like |
| `TextsOf<Schema>` | the authoring view — what a dictionary looks like |
| `InferMessages<typeof i18n>` | the message view of an instance, for helper signatures |
| `InferLocale<typeof i18n>` | the locale union of an instance |
| `matchLocale`, `parseAcceptLanguage` | the resolution primitives, usable standalone |

Helpers that take messages don't need the schema:

```ts
import type { InferMessages } from 'i18nts';

function durationLabel(t: InferMessages<typeof i18n>, minutes: number) {
  return minutes < 60
    ? t.common.duration.minutes({ min: minutes })
    : t.common.duration.hoursMinutes({ hour: Math.floor(minutes / 60), min: minutes % 60 });
}
```

## Development

```sh
bun install
bun run verify   # typecheck + lint + tests + build + smoke tests
```

`bun test` covers runtime behaviour. `bun run typecheck` is itself a test run:
`test/types.test-d.ts` asserts exact derived types and uses `@ts-expect-error` for every
case the library must reject — if a guarantee regresses, typecheck fails. `bun run build`
finishes by importing the built ESM and CJS artifacts and type-checking a consumer against
the published declarations under all three module-resolution modes.

## License

MIT
