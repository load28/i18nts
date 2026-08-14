import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createI18nReact } from '../src/react';
import { i18n } from './fixtures';

const { I18nProvider, useT, useLocale } = createI18nReact(i18n);

function Screen() {
  const t = useT();
  const locale = useLocale();
  return (
    <p data-locale={locale}>
      {t.common.brand} — {t.common.duration.hoursMinutes({ hour: 2, min: 30 })}
    </p>
  );
}

describe('createI18nReact', () => {
  it('renders messages for the provided locale', () => {
    const html = renderToStaticMarkup(
      <I18nProvider locale="ko">
        <Screen />
      </I18nProvider>,
    );

    expect(html).toContain('TooDay — 2시간 30분');
    expect(html).toContain('data-locale="ko"');
  });

  it('switches dictionaries with the locale', () => {
    const html = renderToStaticMarkup(
      <I18nProvider locale="en">
        <Screen />
      </I18nProvider>,
    );

    expect(html).toContain('TooDay — 2h 30m');
    expect(html).toContain('data-locale="en"');
  });

  it('renders nested consumers below the provider', () => {
    const html = renderToStaticMarkup(
      <I18nProvider locale="en">
        <div>
          <section>
            <Screen />
          </section>
        </div>
      </I18nProvider>,
    );

    expect(html).toContain('2h 30m');
  });

  it('throws a named error when used outside the provider', () => {
    expect(() => renderToStaticMarkup(<Screen />)).toThrow(
      '[i18nts] useT/useLocale must be called inside <I18nProvider>',
    );
  });

  it('gives each binding its own context', () => {
    const other = createI18nReact(i18n);

    // `Screen` reads the first binding's context, which `other` does not provide.
    expect(() =>
      renderToStaticMarkup(
        <other.I18nProvider locale="en">
          <Screen />
        </other.I18nProvider>,
      ),
    ).toThrow('[i18nts] useT/useLocale must be called inside <I18nProvider>');
  });
});
