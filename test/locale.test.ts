import { describe, expect, it } from 'bun:test';
import { matchLocale, parseAcceptLanguage } from '../src';

const locales = ['ko', 'en', 'zh-Hans'] as const;
const match = (preference: string | null | undefined) => matchLocale(preference, locales, 'ko');

describe('parseAcceptLanguage', () => {
  it('lowercases and trims tags', () => {
    expect(parseAcceptLanguage(' KO-KR , EN ')).toEqual(['ko-kr', 'en']);
  });

  it('orders by quality, highest first', () => {
    expect(parseAcceptLanguage('ko;q=0.5, en;q=0.9, ja;q=0.7')).toEqual(['en', 'ja', 'ko']);
  });

  it('treats a missing q as 1 and keeps header order among equals', () => {
    expect(parseAcceptLanguage('ko, en, ja')).toEqual(['ko', 'en', 'ja']);
  });

  it('drops tags the client rejected with q=0', () => {
    expect(parseAcceptLanguage('en;q=0, ko')).toEqual(['ko']);
  });

  it('ignores an unparseable q instead of dropping the tag', () => {
    expect(parseAcceptLanguage('en;q=abc')).toEqual(['en']);
  });

  it('skips empty entries', () => {
    expect(parseAcceptLanguage('ko,,en,')).toEqual(['ko', 'en']);
  });
});

describe('matchLocale', () => {
  it('falls back on empty input', () => {
    expect(match(null)).toBe('ko');
    expect(match(undefined)).toBe('ko');
    expect(match('')).toBe('ko');
  });

  it('matches an exact tag', () => {
    expect(match('en')).toBe('en');
  });

  it('matches case-insensitively and returns the declared casing', () => {
    expect(match('ZH-HANS')).toBe('zh-Hans');
  });

  it('prefers an exact tag over a primary-subtag match', () => {
    expect(matchLocale('zh-Hans', ['zh', 'zh-Hans'], 'zh')).toBe('zh-Hans');
  });

  it('falls back to the primary subtag of a regional tag', () => {
    expect(match('en-US')).toBe('en');
    expect(match('ko-KR,en;q=0.9')).toBe('ko');
  });

  it('honours quality over header order', () => {
    expect(match('ko;q=0.2, en;q=0.8')).toBe('en');
  });

  it('skips unsupported tags and takes the first supported one', () => {
    expect(match('fr-FR, de;q=0.9, en;q=0.8')).toBe('en');
  });

  it('falls back when nothing is supported', () => {
    expect(match('fr-FR, de')).toBe('ko');
  });

  it('resolves a wildcard to the fallback', () => {
    expect(match('*')).toBe('ko');
  });

  it('accepts a bare navigator.language value', () => {
    expect(match('en-GB')).toBe('en');
  });
});
