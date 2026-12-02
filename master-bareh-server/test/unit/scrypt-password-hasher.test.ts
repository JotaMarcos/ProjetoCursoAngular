import { describe, expect, test } from 'vitest';

import { OWASP_SCRYPT, ScryptPasswordHasher } from '../../src/modules/auth/infrastructure/scrypt-password-hasher.js';

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher({ N: 2 ** 10, r: 8, p: 1 });

  test('verifica a senha certa e recusa a errada', async () => {
    const hash = await hasher.hash('senha-correta-123');
    expect(await hasher.verify('senha-correta-123', hash)).toBe(true);
    expect(await hasher.verify('senha-errada-123', hash)).toBe(false);
  });

  test('salt aleatório: a mesma senha gera hashes diferentes, com os parâmetros no texto', async () => {
    const [first, second] = await Promise.all([hasher.hash('mesma-senha-123'), hasher.hash('mesma-senha-123')]);
    expect(first).not.toBe(second);
    expect(first).toMatch(/^scrypt\$1024\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  });

  test('hash gerado com outros parâmetros continua válido (permite aumentar o custo depois)', async () => {
    const stronger = new ScryptPasswordHasher({ N: 2 ** 11, r: 8, p: 1 });
    expect(await hasher.verify('senha-correta-123', await stronger.hash('senha-correta-123'))).toBe(true);
  });

  test('normaliza Unicode: "é" composto e decomposto são a mesma senha', async () => {
    const hash = await hasher.hash('café-senha-123');
    expect(await hasher.verify('café-senha-123', hash)).toBe(true);
  });

  test('texto que não é hash scrypt nunca valida', async () => {
    expect(await hasher.verify('qualquer', 'plain:qualquer')).toBe(false);
    expect(await hasher.verify('qualquer', '')).toBe(false);
  });

  test('padrão de produção segue a OWASP (N=2^15, r=8, p=3)', () => {
    expect(OWASP_SCRYPT).toEqual({ N: 32768, r: 8, p: 3 });
  });
});
