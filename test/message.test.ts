import { describe, expect, it } from 'bun:test';
import { defineMessages, type MessageParam, msg } from '../src';
import { i18n, ko } from './fixtures';

/** Brands a raw value as an interpolation slot, the way a dictionary function receives one. */
const param = (value: string | number) => value as MessageParam<'x'>;
/** `msg` is typed by its param set but evaluates to a string — unwrap it for assertions. */
const text = (template: object) => template as unknown as string;

describe('msg', () => {
  it('interpolates values into the template', () => {
    expect(text(msg`${param(2)}시간 ${param(30)}분`)).toBe('2시간 30분');
  });

  it('renders a template with no interpolation', () => {
    expect(text(msg`hello`)).toBe('hello');
  });

  it('renders leading and trailing interpolations', () => {
    expect(text(msg`${param(7)}`)).toBe('7');
    expect(text(msg`${param(7)} tasks`)).toBe('7 tasks');
    expect(text(msg`tasks: ${param(7)}`)).toBe('tasks: 7');
  });

  it('stringifies numeric params, zero included', () => {
    expect(text(msg`${param(0)}개`)).toBe('0개');
  });

  it('renders the same param interpolated twice', () => {
    expect(text(msg`${param('a')}-${param('a')}`)).toBe('a-a');
  });
});

describe('defineMessages', () => {
  it('returns the dictionary unchanged at runtime', () => {
    const texts = { greeting: 'hi' } as const;
    expect(defineMessages<{ greeting: string }>()(texts)).toBe(texts);
  });

  it('keeps param-free leaves as plain strings', () => {
    expect(ko.common.brand).toBe('TooDay');
    expect(ko.common.status.done).toBe('완료');
  });

  it('renders parameterised leaves through the message view', () => {
    const t = i18n.getDictionary('ko');
    expect(t.common.duration.hoursMinutes({ hour: 2, min: 30 })).toBe('2시간 30분');
    expect(t.projects.progress({ done: 3, total: 8 })).toBe('3/8 완료');
    expect(t.today.hero.today({ date: '5월 3일 토요일' })).toBe('오늘 · 5월 3일 토요일');
  });
});
