import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Os testes de integração sobem um PostgreSQL real em container (download da imagem na 1ª vez).
    hookTimeout: 180_000,
    testTimeout: 30_000
  }
});
