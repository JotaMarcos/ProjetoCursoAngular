import { describe, expect, test } from 'vitest';

import { normalizeEmail, PersonalDataCipher } from '../../src/shared/crypto/personal-data-cipher.js';

const SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';

describe('PersonalDataCipher', () => {
  const cipher = new PersonalDataCipher(SECRET);

  test('cifra e decifra; o mesmo valor gera textos diferentes (IV aleatório)', () => {
    const first = cipher.encrypt('maria@gmail.com', 'users.email');
    const second = cipher.encrypt('maria@gmail.com', 'users.email');
    expect(first).not.toBe(second);
    expect(first).not.toContain('maria');
    expect(first).toMatch(/^v1\.1\./);
    expect(cipher.decrypt(first, 'users.email')).toBe('maria@gmail.com');
  });

  test('acentos e caracteres fora do ASCII sobrevivem', () => {
    expect(cipher.decrypt(cipher.encrypt('João Ñandú 😀', 'users.name'), 'users.name')).toBe('João Ñandú 😀');
  });

  test('valor de outra coluna, adulterado ou de outra chave é recusado', () => {
    const stored = cipher.encrypt('maria@gmail.com', 'users.email');
    expect(() => cipher.decrypt(stored, 'users.name')).toThrow();
    const parts = stored.split('.');
    parts[4] = Buffer.from('outro-texto').toString('base64url');
    expect(() => cipher.decrypt(parts.join('.'), 'users.email')).toThrow();
    expect(() => new PersonalDataCipher(`${SECRET}-diferente`).decrypt(stored, 'users.email')).toThrow();
    expect(() => new PersonalDataCipher(SECRET, '2').decrypt(stored, 'users.email')).toThrow(/chave "1"/);
  });

  test('índice cego: determinístico, 32 bytes e dependente do segredo', () => {
    const index = cipher.emailIndex(normalizeEmail('  Maria@Gmail.COM '));
    expect(index).toHaveLength(32);
    expect(index.equals(cipher.emailIndex('maria@gmail.com'))).toBe(true);
    expect(index.equals(new PersonalDataCipher(`${SECRET}-diferente`).emailIndex('maria@gmail.com'))).toBe(false);
  });

  test('recusa segredo curto ou id de chave inválido', () => {
    expect(() => new PersonalDataCipher('curto')).toThrow(/32 caracteres/);
    expect(() => new PersonalDataCipher(SECRET, 'id com espaço')).toThrow();
  });
});
