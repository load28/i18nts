/**
 * Bundles the two entry points twice — ESM for modern consumers, CJS so the
 * library still resolves from `require`-based TypeScript projects.
 *
 * React is external in both: it is an optional peer, and the core entry must stay
 * importable in projects that have no React at all.
 */
const entrypoints = ['src/index.ts', 'src/react.ts'];
const externals = ['react'];

// No code splitting: the React entry imports only types from the core, so the two
// entries share no runtime code and a shared chunk would buy nothing.
const builds = [
  { format: 'esm', naming: '[dir]/[name].js' },
  { format: 'cjs', naming: '[dir]/[name].cjs' },
] as const;

for (const build of builds) {
  const result = await Bun.build({
    entrypoints,
    outdir: 'dist',
    target: 'browser',
    format: build.format,
    naming: build.naming,
    external: externals,
    minify: false,
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error(`${build.format} build failed`);
  }

  console.log(`${build.format}: ${result.outputs.map((output) => output.path.split('/').pop()).join(', ')}`);
}

/**
 * Legacy `moduleResolution: node10` projects never read the `exports` map, so
 * `i18nts/react` has to exist as a real directory with its own manifest.
 * Modern resolvers pick the `exports` entry and never see this.
 */
await Bun.write(
  'react/package.json',
  `${JSON.stringify(
    {
      name: 'i18nts-react',
      private: true,
      main: '../dist/react.cjs',
      module: '../dist/react.js',
      types: '../dist/react.d.ts',
    },
    null,
    2,
  )}\n`,
);

console.log('legacy: react/package.json');

export {};
