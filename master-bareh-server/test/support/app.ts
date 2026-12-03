import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import type { Kysely } from 'kysely';
import { pino } from 'pino';

import { createApp, type AppDependencies } from '../../src/app.js';
import type { Role } from '../../src/modules/auth/domain/user.js';
import { PgUserRepository } from '../../src/modules/auth/infrastructure/pg-user-repository.js';
import { ScryptPasswordHasher } from '../../src/modules/auth/infrastructure/scrypt-password-hasher.js';
import type { Database } from '../../src/shared/db/schema.js';
import { testCipher } from './postgres.js';

/** Parâmetros leves só nos testes: o algoritmo é o mesmo, mas cada hash leva milissegundos. */
export const fastHasher = new ScryptPasswordHasher({ N: 2 ** 10, r: 8, p: 1 });

export const TEST_PASSWORD = 'senha-de-teste-123';

export interface TestApp {
  baseUrl: string;
  close(): Promise<void>;
}

export async function startTestApp(db: Kysely<Database>, overrides: Partial<AppDependencies> = {}): Promise<TestApp> {
  const app = createApp({
    env: {
      TRUST_PROXY: 0,
      RATE_LIMIT_PER_MINUTE: 10_000,
      SESSION_TTL_HOURS: 8,
      LOGIN_MAX_ATTEMPTS: 3,
      LOGIN_LOCK_MINUTES: 15,
      COOKIE_SECURE: false,
      ALLOWED_ORIGINS: ['site-confiavel.test'],
      DEMO_ACCOUNTS: 'on',
      DEMO_STUDENT_USERNAME: 'aluno-master-bareh'
    },
    db,
    cipher: testCipher,
    logger: pino({ level: 'silent' }),
    imageFinder: { findFor: async () => 'https://upload.wikimedia.org/fake.png' },
    passwordHasher: fastHasher,
    ...overrides
  });
  const server: Server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  return {
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`,
    close: () => new Promise(resolve => server.close(() => resolve()))
  };
}

/** O nome de usuário vem da parte local do e-mail (editor@cursos.test vira \"editor\"). */
export async function createUser(db: Kysely<Database>, email: string, role: Role, password = TEST_PASSWORD, demo = false) {
  const username = email.split('@')[0]!;
  return new PgUserRepository(db, testCipher).create({ username, name: `Nome de ${username}`, email, role, demo, passwordHash: await fastHasher.hash(password) }, null);
}

/** Faz login e devolve o valor pronto para o cabeçalho Cookie. */
/** login: e-mail ou nome de usuário. */
export async function login(baseUrl: string, login: string, password = TEST_PASSWORD): Promise<string> {
  const response = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password })
  });
  if (response.status !== 200) {
    throw new Error(`Login de ${login} falhou com HTTP ${response.status}`);
  }
  return response.headers.get('set-cookie')!.split(';')[0]!;
}
