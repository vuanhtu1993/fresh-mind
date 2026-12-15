import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: {
    jsx: {
      runtime: 'automatic',
      importSource: 'preact'
    }
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
    coverage: {
      include: ['extension/lib/daily.js', 'extension/lib/settings.js'],
      thresholds: { perFile: true, lines: 80, branches: 80, functions: 80, statements: 80 }
    }
  }
});
