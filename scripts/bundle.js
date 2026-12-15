import * as esbuild from 'esbuild';
import { fileURLToPath } from 'node:url';

const externalReleasePolicyPlugin = {
  name: 'external-release-policy',
  setup(build) {
    build.onResolve({ filter: /release-policy\.js$/ }, () => ({
      path: './lib/release-policy.js',
      external: true
    }));
  }
};

/**
 * Returns the esbuild configuration for bundling the FreshMind New Tab UI.
 */
export function getBuildOptions() {
  return {
    entryPoints: [{ in: 'src/newtab/main.jsx', out: 'newtab' }],
    outdir: 'extension',
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    minify: true,
    external: ['./lib/release-policy.js'],
    plugins: [externalReleasePolicyPlugin]
  };
}

/**
 * Bundles `src/newtab/main.jsx` into `extension/newtab.js`.
 */
export async function bundleExtension({ watch = false } = {}) {
  const options = getBuildOptions();
  if (watch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
    return { outputs: ['extension/newtab.js'], context: ctx };
  }
  await esbuild.build(options);
  return { outputs: ['extension/newtab.js'] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await bundleExtension({ watch: process.argv.includes('--watch') });
}

