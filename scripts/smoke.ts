/**
 * Post-build smoke test: exercises the *published* artifacts, not the sources.
 *
 * Bundlers can produce a file that looks fine and exports nothing — importing the
 * real output and calling through it is the only way to catch that. Runs as part of
 * `bun run build`, so a broken bundle cannot pass.
 */

import { symlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const url = (path: string) => new URL(path, import.meta.url).href;

function assert(condition: unknown, what: string): void {
  if (!condition) throw new Error(`smoke: ${what}`);
  console.log(`  ok  ${what}`);
}

/** `moduleResolution: node16` needs a real package directory to walk the exports map. */
async function linkSelf(): Promise<void> {
  try {
    await symlink('..', 'node_modules/i18nts', 'dir');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}

const dictionaries = {
  ko: { brand: 'TooDay', duration: ({ min }: { min: string | number }) => `${min}분` },
  en: { brand: 'TooDay', duration: ({ min }: { min: string | number }) => `${min}m` },
};

const config = { locales: ['ko', 'en'], defaultLocale: 'ko', dictionaries };

/** The built artifacts are loaded dynamically, so their shape is restated here. */
interface DistI18n {
  getDictionary: (locale: string) => (typeof dictionaries)['ko'];
  resolveLocale: (preference: string | null | undefined) => string;
  isLocale: (value: unknown) => boolean;
}
type DistCreateI18n = () => (config: unknown) => DistI18n;

function checkCore(createI18n: unknown, label: string): DistI18n {
  const i18n = (createI18n as DistCreateI18n)()(config);

  assert(i18n.getDictionary('ko').brand === 'TooDay', `${label}: string message`);
  assert(i18n.getDictionary('en').duration({ min: 30 }) === '30m', `${label}: parameterised message`);
  assert(i18n.resolveLocale('en-US,ko;q=0.8') === 'en', `${label}: resolveLocale`);
  assert(i18n.isLocale('fr') === false, `${label}: isLocale`);

  return i18n;
}

await linkSelf();

console.log('esm entry');
const esm = await import(url('../dist/index.js'));
assert(typeof esm.msg === 'function', 'esm: msg exported');
assert(typeof esm.defineMessages === 'function', 'esm: defineMessages exported');
assert(typeof esm.matchLocale === 'function', 'esm: matchLocale exported');
assert(typeof esm.parseAcceptLanguage === 'function', 'esm: parseAcceptLanguage exported');
const i18n = checkCore(esm.createI18n, 'esm');

console.log('cjs entry');
const cjs = require('../dist/index.cjs');
assert(typeof cjs.msg === 'function', 'cjs: msg exported');
checkCore(cjs.createI18n, 'cjs');

console.log('react entry');
const react = await import(url('../dist/react.js'));
const { I18nProvider, useT } = react.createI18nReact(i18n);
const Screen = () => createElement('p', null, useT().duration({ min: 30 }));
const html = renderToStaticMarkup(createElement(I18nProvider, { locale: 'en' }, createElement(Screen)));
assert(html === '<p>30m</p>', 'react: renders through the provider');

const cjsReact = require('../dist/react.cjs');
assert(typeof cjsReact.createI18nReact === 'function', 'cjs: createI18nReact exported');

console.log('declarations');
for (const name of ['index.d.ts', 'index.d.cts', 'react.d.ts', 'react.d.cts']) {
  assert(await Bun.file(`dist/${name}`).exists(), `declarations: ${name}`);
}
