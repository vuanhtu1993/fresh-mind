import { expect, it } from 'vitest';
import { getBuildOptions, getContentBuildOptions } from '../../scripts/bundle.js';

it('configures esbuild for Preact ESM and keeps release-policy external', () => {
  const options = getBuildOptions();
  expect(options.format).toBe('esm');
  expect(options.jsx).toBe('automatic');
  expect(options.jsxImportSource).toBe('preact');
  expect(options.external).toContain('./lib/release-policy.js');
});

it('configures esbuild for Shadow DOM content script IIFE with CSS text loader', () => {
  const content = getContentBuildOptions();
  expect(content.format).toBe('iife');
  expect(content.jsx).toBe('automatic');
  expect(content.jsxImportSource).toBe('preact');
  expect(content.loader['.css']).toBe('text');
});
