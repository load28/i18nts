import { describe, expect, it } from 'bun:test';
import { createI18n } from '../src';
import { en, i18n, ko, type MessageSchema } from './fixtures';

describe('createI18n', () => {
  it('exposes the configured locales and default', () => {
    expect(i18n.locales).toEqual(['ko', 'en']);
    expect(i18n.defaultLocale).toBe('ko');
  });

  it('copies the locale list so later mutation cannot widen it', () => {
    const source: ('ko' | 'en')[] = ['ko', 'en'];
    const instance = createI18n<MessageSchema>()({
      locales: source,
      defaultLocale: 'ko',
      dictionaries: { ko, en },
    });

    (source as string[]).push('fr');

    expect(instance.locales).toEqual(['ko', 'en']);
    expect(instance.resolveLocale('fr')).toBe('ko');
    expect(instance.isLocale('fr')).toBe(false);
  });

  it('returns the dictionary registered for a locale', () => {
    expect(i18n.getDictionary('ko').common.brand).toBe(ko.common.brand);
    expect(i18n.getDictionary('en').common.status.todo).toBe(en.common.status.todo);
  });

  it('renders the same message differently per locale', () => {
    expect(i18n.getDictionary('ko').common.duration.minutes({ min: 30 })).toBe('30분');
    expect(i18n.getDictionary('en').common.duration.minutes({ min: 30 })).toBe('30m');
  });

  it('resolves locales from a preference string', () => {
    expect(i18n.resolveLocale('en-US,ko;q=0.8')).toBe('en');
    expect(i18n.resolveLocale('ja')).toBe('ko');
    expect(i18n.resolveLocale(null)).toBe('ko');
  });

  it('narrows untrusted values with isLocale', () => {
    expect(i18n.isLocale('en')).toBe(true);
    expect(i18n.isLocale('fr')).toBe(false);
    expect(i18n.isLocale(null)).toBe(false);
    expect(i18n.isLocale(42)).toBe(false);
    expect(i18n.isLocale(undefined)).toBe(false);
  });

  it('returns a stable dictionary reference across calls', () => {
    expect(i18n.getDictionary('ko')).toBe(i18n.getDictionary('ko'));
  });
});
