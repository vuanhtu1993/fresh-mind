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
 * Returns the esbuild configuration for bundling the Shadow DOM translation content script.
 */
export function getContentBuildOptions() {
  return {
    entryPoints: [{ in: 'src/content/translate.jsx', out: 'content-translate' }],
    outdir: 'extension',
    bundle: true,
    format: 'iife',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    minify: true,
    loader: { '.css': 'text' }
  };
}

/**
 * Bundles `src/newtab/main.jsx` into `extension/newtab.js` and
 * `src/content/translate.jsx` into `extension/content-translate.js`.
 */
export async function bundleExtension({ watch = false } = {}) {
  const newtabOptions = getBuildOptions();
  const contentOptions = getContentBuildOptions();
  const outputs = ['extension/newtab.js', 'extension/content-translate.js'];

  if (watch) {
    const [newtabCtx, contentCtx] = await Promise.all([
      esbuild.context(newtabOptions),
      esbuild.context(contentOptions)
    ]);
    await Promise.all([newtabCtx.watch(), contentCtx.watch()]);
    return { outputs, context: newtabCtx, contexts: [newtabCtx, contentCtx] };
  }

  await Promise.all([
    esbuild.build(newtabOptions),
    esbuild.build(contentOptions)
  ]);
  return { outputs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await bundleExtension({ watch: process.argv.includes('--watch') });
}
