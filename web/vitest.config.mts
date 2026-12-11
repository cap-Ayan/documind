import { defineConfig } from 'vitest/config';

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: { alias: { '@': new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') } },
  test: { include: ['lib/**/*.test.ts', 'components/**/*.test.tsx'] },
});
