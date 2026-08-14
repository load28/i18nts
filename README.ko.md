# i18nts

[English](./README.md) · **한국어**

TypeScript를 위한 타입 안전 스키마 우선(schema-first) 국제화 라이브러리. 런타임 의존성도,
빌드 단계도, 메시지 추출 과정도 없습니다. 스키마 하나와 로케일별 사전, 그리고 자동완성과
함수 파라미터를 스키마에서 그대로 받아오는 체이너블한 `t`가 전부입니다.

```ts
t.today.hero.remaining({ count: 3 });
//        ^ 자동완성          ^ 스키마에서 추론되며, 필수입니다
```

컴파일러가 계약 전체를 강제합니다. 키 누락, 잉여 키, 파라미터가 선언된 메시지를 평범한
문자열로 작성한 경우, 선언된 파라미터 중 하나를 보간하지 않은 템플릿까지 — 모두 사전에서,
문제가 되는 바로 그 줄에서 컴파일 에러가 됩니다.

## 설치

```sh
bun add i18nts     # npm i i18nts / pnpm add i18nts / yarn add i18nts
```

ESM과 CJS를 각각의 타입 선언과 함께 제공합니다. `bundler`, `node16`/`nodenext`, 그리고
레거시 `node10` 모듈 해석 방식 모두에서 동작합니다. React는 선택적 peer 의존성이며
`i18nts/react`를 쓸 때만 필요합니다. TypeScript 5.4 이상이 필요합니다.

## 빠른 시작

### 1. 스키마 선언하기

파일 하나가 모든 메시지의 구조와 파라미터 계약을 소유합니다. 로케일은 여기서 파생될 뿐,
구조를 다시 선언하지 않습니다.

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

`Msg`는 파라미터가 없는 메시지입니다. `Msg<'min'>`은 `min` 파라미터를 요구하고,
`Msg<'a' | 'b'>`는 둘 다 요구합니다.

### 2. 로케일별 사전 작성하기

파라미터가 없는 메시지는 평범한 문자열입니다. 파라미터가 있는 메시지는 `msg` 태그드
템플릿으로 만든 함수입니다.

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

`defineMessages`는 런타임에서는 항등 함수입니다. 이 함수가 주는 보장은 전부 타입 수준의
보장입니다.

### 3. 인스턴스 만들기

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

로케일 유니온은 `locales`에서 추론됩니다. 따라서 `defaultLocale`의 오타, 빠진 사전,
목록에 없는 로케일의 사전은 모두 컴파일 에러입니다.

### 4. 사용하기

```ts
const t = i18n.getDictionary(i18n.resolveLocale(request.headers.get('Accept-Language')));

t.common.brand; // 'TooDay'
t.common.duration.hoursMinutes({ hour: 2, min: 30 }); // '2시간 30분'
```

## React

`createI18nReact`는 인스턴스를 React에 한 번만 바인딩합니다. 호출부에서 스키마 제네릭을
다시 적을 필요가 없습니다.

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

프로바이더는 사전이 아니라 **로케일**을 받습니다. 사전은 함수를 담고 있으므로, props 밖에
두면 SSR 경계를 넘어 직렬화되는 대상에서도 자연히 빠집니다. 서버 로더에서 로케일을 결정해
그 값만 넘기고, 사전 선택은 렌더 시점의 프로바이더에게 맡기세요.

`useT`와 `useLocale`은 프로바이더 밖에서 호출되면 이름이 붙은 에러를 던집니다.

## 로케일 해석

`resolveLocale`은 `Accept-Language` 헤더나 `navigator.language` 같은 단일 값을 받습니다.

```ts
i18n.resolveLocale('en-US,ko;q=0.8'); // 'en'  — 정확한 언어 매칭, 지역 코드는 제거
i18n.resolveLocale('ko;q=0.2, en;q=0.9'); // 'en'  — 헤더 순서보다 q 값이 우선
i18n.resolveLocale('fr'); // 'ko'  — defaultLocale로 폴백
i18n.resolveLocale(null); // 'ko'
```

매칭은 대소문자를 구분하지 않으며 태그마다 두 단계로 시도합니다. 먼저 정확한 태그 매칭
(그래서 `zh-Hans`가 단순 `zh`보다 우선), 다음으로 기본 서브태그 매칭(그래서 `ko-KR`이
`ko`를 찾아냄)입니다. `q=0`으로 전달된 태그는 버려지고, `*`는 기본 로케일로 해석됩니다.

`isLocale`은 쿠키나 라우트 파라미터처럼 신뢰할 수 없는 값을 로케일 유니온으로 좁혀줍니다.

```ts
const preferred = i18n.isLocale(cookie) ? cookie : i18n.defaultLocale;
```

## 컴파일러가 잡아내는 것들

`brand: Msg`와 `duration: Msg<'hour' | 'min'>`이 주어졌을 때:

```ts
defineMessages<MessageSchema>()({
  duration: ({ hour, min }) => msg`${hour}시간 ${min}분`,      // ok
  duration: ({ hour, min }) => msg`${hour}시간에서 ${min}분`,  // ok — 순서는 자유
  duration: '두 시간',                    // error: 파라미터가 있는 메시지는 문자열이 아님
  duration: ({ hour }) => msg`${hour}시간`, // error: `min`이 선언됐지만 보간되지 않음
  brand: () => msg`TooDay`,              // error: 파라미터 없는 메시지는 함수가 아님
  durtion: ({ hour, min }) => msg`…`,    // error: 잉여 키, 중첩 깊이와 무관하게
  // error: 스키마 키에 해당하는 항목이 아예 없으면 키 누락
});

t.common.duration({ hour: 2 }); // error: `min`은 필수
t.common.duration({ hour: 2, min: 30, sec: 0 }); // error: `sec`은 선언된 파라미터가 아님
t.common.brand(); // error: 파라미터 없는 메시지는 문자열이라 호출할 수 없음
i18n.getDictionary('fr'); // error: 'fr'은 설정된 로케일이 아님
```

번역을 안심하고 넘길 수 있게 해주는 것이 바로 이 보간 검사입니다. 번역자는 메시지를 자유롭게
고쳐 쓰거나 순서를 바꿀 수 있지만, 코드가 넘기는 값을 소리 없이 누락시킬 수는 없습니다.

## API

### `createI18n<Schema>()(config)`

| 설정 | |
| --- | --- |
| `locales` | 제공하는 모든 로케일. 로케일 유니온이 여기서 추론됨 |
| `defaultLocale` | 매칭되는 것이 없을 때 사용. `locales` 중 하나여야 함 |
| `dictionaries` | 로케일당 정확히 하나씩 |

`I18n<Schema, Locale>`을 반환합니다:

| 멤버 | |
| --- | --- |
| `locales` | 설정된 목록(복사본) |
| `defaultLocale` | 설정된 기본 로케일 |
| `getDictionary(locale)` | 해당 로케일의 메시지 뷰 |
| `resolveLocale(preference)` | 선호 문자열에 가장 잘 맞는 지원 로케일 |
| `isLocale(value)` | `unknown`을 로케일 유니온으로 좁히는 타입 가드 |

### `defineMessages<Schema>()(texts)`

한 로케일의 사전을 만들고 검증합니다. 런타임에서는 항등 함수입니다.

### ``msg`...` ``

파라미터가 있는 메시지를 위한 태그드 템플릿. 어떤 파라미터를 보간했는지 기록해 두어,
스키마 검사가 파라미터를 빠뜨린 템플릿을 거부할 수 있게 합니다.

### `createI18nReact(i18n)` — `i18nts/react`에서 제공

해당 인스턴스에 바인딩된 `{ I18nProvider, useT, useLocale }`을 반환합니다.

### 타입

| | |
| --- | --- |
| `Msg<P>` | 스키마에 메시지 슬롯을 선언 |
| `MessagesOf<Schema>` | 소비 뷰 — `t`의 생김새 |
| `TextsOf<Schema>` | 작성 뷰 — 사전의 생김새 |
| `InferMessages<typeof i18n>` | 인스턴스의 메시지 뷰. 헬퍼 시그니처에 사용 |
| `InferLocale<typeof i18n>` | 인스턴스의 로케일 유니온 |
| `matchLocale`, `parseAcceptLanguage` | 로케일 해석 프리미티브. 단독으로도 사용 가능 |

메시지를 받는 헬퍼에는 스키마가 필요하지 않습니다.

```ts
import type { InferMessages } from 'i18nts';

function durationLabel(t: InferMessages<typeof i18n>, minutes: number) {
  return minutes < 60
    ? t.common.duration.minutes({ min: minutes })
    : t.common.duration.hoursMinutes({ hour: Math.floor(minutes / 60), min: minutes % 60 });
}
```

## 개발

```sh
bun install
bun run verify   # 타입체크 + 린트 + 테스트 + 빌드 + 스모크 테스트
```

`bun test`는 런타임 동작을 다룹니다. `bun run typecheck` 자체가 하나의 테스트 실행입니다.
`test/types.test-d.ts`가 파생된 타입을 정확히 단언하고, 라이브러리가 거부해야 하는 모든
경우에 `@ts-expect-error`를 사용합니다. 보장이 하나라도 퇴행하면 타입체크가 실패합니다.
`bun run build`는 마지막에 빌드된 ESM·CJS 산출물을 실제로 임포트하고, 배포되는 타입 선언에
대해 세 가지 모듈 해석 방식 모두에서 소비자 코드를 타입체크합니다.

## 라이선스

MIT
