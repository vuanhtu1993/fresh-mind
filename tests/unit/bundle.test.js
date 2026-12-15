import { expect, it } from 'vitest';
import { getBuildOptions } from '../../scripts/bundle.js';

it('configures esbuild for Preact ESM and keeps release-policy external', () => {
  const options = getBuildOptions();
  expect(options.format).toBe('esm');
  expect(options.jsx).toBe('automatic');
  expect(options.jsxImportSource).toBe('preact');
  expect(options.external).toContain('./lib/release-policy.js');
});

