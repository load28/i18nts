import { createI18n, defineMessages, type Msg, msg } from '../src';

/**
 * A schema shaped like a real app's: nesting, param-free leaves, and messages with
 * one or several params.
 */
export interface MessageSchema {
  common: {
    brand: Msg;
    duration: {
      minutes: Msg<'min'>;
      hours: Msg<'hour'>;
      hoursMinutes: Msg<'hour' | 'min'>;
    };
    status: {
      todo: Msg;
      done: Msg;
    };
  };
  today: {
    hero: {
      today: Msg<'date'>;
      remainingCount: Msg<'count'>;
    };
  };
  projects: {
    progress: Msg<'done' | 'total'>;
  };
}

export const ko = defineMessages<MessageSchema>()({
  common: {
    brand: 'TooDay',
    duration: {
      minutes: ({ min }) => msg`${min}분`,
      hours: ({ hour }) => msg`${hour}시간`,
      hoursMinutes: ({ hour, min }) => msg`${hour}시간 ${min}분`,
    },
    status: {
      todo: '할 일',
      done: '완료',
    },
  },
  today: {
    hero: {
      today: ({ date }) => msg`오늘 · ${date}`,
      remainingCount: ({ count }) => msg`${count}개`,
    },
  },
  projects: {
    progress: ({ done, total }) => msg`${done}/${total} 완료`,
  },
});

export const en = defineMessages<MessageSchema>()({
  common: {
    brand: 'TooDay',
    duration: {
      minutes: ({ min }) => msg`${min}m`,
      hours: ({ hour }) => msg`${hour}h`,
      hoursMinutes: ({ hour, min }) => msg`${hour}h ${min}m`,
    },
    status: {
      todo: 'To do',
      done: 'Done',
    },
  },
  today: {
    hero: {
      // Params may be reordered or repeated freely — only the set has to match.
      today: ({ date }) => msg`Today · ${date}`,
      remainingCount: ({ count }) => msg`${count} left`,
    },
  },
  projects: {
    progress: ({ done, total }) => msg`${done}/${total} done`,
  },
});

export const i18n = createI18n<MessageSchema>()({
  locales: ['ko', 'en'],
  defaultLocale: 'ko',
  dictionaries: { ko, en },
});
