/**
 * Mirrors the emitted `.d.ts` files as `.d.cts` so the `require` export condition
 * has declarations under `node16`/`nodenext` module resolution.
 *
 * Relative specifiers are rewritten from `./x.js` to `./x.cjs`: in a CommonJS
 * declaration file TypeScript resolves `./x.cjs` to `x.d.cts`, whereas `./x.js`
 * would land on the ESM `x.d.ts` and be rejected as a module-kind mismatch.
 */
import { readdir } from 'node:fs/promises';

const RELATIVE_SPECIFIER = /(from\s+['"])(\.\.?\/[^'"]+)\.js(['"])/g;

const declarations = (await readdir('dist')).filter((name) => name.endsWith('.d.ts'));

if (declarations.length === 0) throw new Error('no declaration files found in dist');

for (const name of declarations) {
  const source = await Bun.file(`dist/${name}`).text();
  const rewritten = source.replace(RELATIVE_SPECIFIER, '$1$2.cjs$3');
  await Bun.write(`dist/${name.replace(/\.d\.ts$/, '.d.cts')}`, rewritten);
}

console.log(`types: mirrored ${declarations.length} declaration file(s) to .d.cts`);
