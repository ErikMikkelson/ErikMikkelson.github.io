import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    watch: false,
    globals: true,
    environment: 'node',
    include: ['tools/**/*.test.mjs'],
    restoreMocks: true,
  },
});
