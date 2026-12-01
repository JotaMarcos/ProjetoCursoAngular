import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

import type { PasswordHasher } from '../application/ports.js';

export interface ScryptParams {
  /** Custo de CPU e memória (potência de 2). */
  N: number;
  r: number;
  p: number;
}

/**
 * Uma das combinações equivalentes da OWASP Password Storage Cheat Sheet (N=2^15, r=8, p=3):
 * usa 32 MB por hash, em vez dos 128 MB de N=2^17, o que cabe numa VPS pequena com logins simultâneos.
 * O scrypt é nativo do Node: sem dependência compilada, a imagem roda igual em amd64 e arm64.
 */
export const OWASP_SCRYPT: ScryptParams = { N: 2 ** 15, r: 8, p: 3 };

const KEY_LENGTH = 32;
const SALT_LENGTH = 16;

function derive(password: string, salt: Buffer, { N, r, p }: ScryptParams): Promise<Buffer> {
  // maxmem precisa passar de 128 * N * r bytes; o dobro dá folga.
  const options: ScryptOptions = { N, r, p, maxmem: 256 * N * r };
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, options, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

/** Formato guardado: scrypt$N$r$p$salt$hash (base64). Os parâmetros ficam no hash para permitir aumentá-los depois. */
export class ScryptPasswordHasher implements PasswordHasher {
  constructor(private readonly params: ScryptParams = OWASP_SCRYPT) {}

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH);
    const key = await derive(password, salt, this.params);
    const { N, r, p } = this.params;
    return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$');
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const [algorithm, N, r, p, salt, key] = stored.split('$');
    if (algorithm !== 'scrypt' || !N || !r || !p || !salt || !key) {
      return false;
    }
    const expected = Buffer.from(key, 'base64');
    const actual = await derive(password, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
}
