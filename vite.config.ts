import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths so the build works on GitHub Pages
  // (https://<owner>.github.io/<repo>/) or any static host.
  base: './',
  test: {
    include: ['src/**/*.test.ts'],
  },
});
