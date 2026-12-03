import { createHash } from 'node:crypto';

import { beforeEach, describe, expect, test } from 'vitest';

import { ExternalLoginService, type OAuthTransaction } from '../../src/modules/auth/application/external-login-service.js';
import type { ExternalIdentity, IdentityProvider } from '../../src/modules/auth/application/ports.js';
import { InMemoryUsers } from './auth-fakes.js';

class FakeProvider implements IdentityProvider {
  readonly id = 'google' as const;
  identity: ExternalIdentity = { provider: 'google', subject: 'g-1', email: 'maria@gmail.com', emailVerified: true, name: 'Maria Souza' };
  received: { code: string; verifier: string; nonce: string } | null = null;
  fail = false;

  authorizationUrl({ state, nonce, codeChallenge }: { state: string; nonce: string; codeChallenge: string }) {
    return `https://provedor.test/auth?state=${state}&nonce=${nonce}&code_challenge=${codeChallenge}`;
  }

  async identify(code: string, verifier: string, nonce: string) {
    if (this.fail) throw new Error('HTTP 500');
    this.received = { code, verifier, nonce };
    return this.identity;
  }
}

describe('ExternalLoginService', () => {
  let users: InMemoryUsers;
  let provider: FakeProvider;
  let service: ExternalLoginService;
  let transaction: OAuthTransaction;

  const complete = (params: { code?: string; state?: string; error?: string } = {}) =>
    service.complete('google', { code: 'codigo', state: transaction.state, ...params }, transaction);

  beforeEach(() => {
    users = new InMemoryUsers(() => new Date());
    provider = new FakeProvider();
    service = new ExternalLoginService([provider], users);
    transaction = service.begin('google').transaction;
  });

  test('begin gera state, nonce e verifier aleatórios e envia só o S256 do verifier', () => {
    const { url, transaction: other } = service.begin('google');
    expect(other.state).not.toBe(transaction.state);
    expect(other.codeVerifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const challenge = createHash('sha256').update(other.codeVerifier).digest('base64url');
    expect(url).toContain(`code_challenge=${challenge}`);
    expect(url).not.toContain(other.codeVerifier);
    expect(service.enabled()).toEqual(['google']);
  });

  test('primeira entrada cria aluno sem senha, com nome de usuário sugerido, e liga a conta', async () => {
    const user = await complete();
    expect(user).toMatchObject({ username: 'maria-souza', name: 'Maria Souza', email: 'maria@gmail.com', role: 'student' });
    expect(users.users[0]!.passwordHash).toBeNull();
    expect(provider.received).toEqual({ code: 'codigo', verifier: transaction.codeVerifier, nonce: transaction.nonce });
    expect(await complete()).toMatchObject({ id: user.id });
    expect(users.users).toHaveLength(1);
  });

  test('nome de usuário ocupado ganha sufixo', async () => {
    await users.create({ username: 'maria-souza', name: 'Outra', email: 'outra@cursos.test', role: 'student', passwordHash: 'x' });
    expect((await complete()).username).toMatch(/^maria-souza-[0-9a-f]{6}$/);
  });

  test('aluno que já tinha conta com o mesmo e-mail verificado é ligado, não duplicado', async () => {
    const existing = await users.create({ username: 'maria', name: 'Maria', email: 'maria@gmail.com', role: 'student', passwordHash: 'x' });
    expect(await complete()).toMatchObject({ id: existing.id, username: 'maria' });
    expect(await users.findByIdentity('google', 'g-1')).toMatchObject({ id: existing.id });
  });

  test.each([
    ['admin', 'admin' as const, false],
    ['editor', 'editor' as const, false],
    ['conta demo', 'student' as const, true]
  ])('e-mail de %s não entra por provedor', async (_caso, role, demo) => {
    await users.create({ username: 'equipe', name: 'Equipe', email: 'maria@gmail.com', role, demo, passwordHash: 'x' });
    await expect(complete()).rejects.toMatchObject({ code: 'conta-da-equipe' });
  });

  test('e-mail não verificado ou ausente é recusado', async () => {
    provider.identity = { ...provider.identity, emailVerified: false };
    await expect(complete()).rejects.toMatchObject({ code: 'email-nao-verificado' });
    provider.identity = { ...provider.identity, email: null, emailVerified: true };
    await expect(complete()).rejects.toMatchObject({ code: 'email-nao-verificado' });
  });

  test('conta desativada não entra, nem pela ligação já existente', async () => {
    const user = await complete();
    users.users.find(item => item.id === user.id)!.active = false;
    await expect(complete()).rejects.toMatchObject({ code: 'conta-desativada' });
  });

  test('state diferente, transação ausente ou de outro provedor: expirado (proteção contra CSRF)', async () => {
    await expect(complete({ state: 'outro-state' })).rejects.toMatchObject({ code: 'expirado' });
    await expect(service.complete('google', { code: 'c', state: transaction.state }, null)).rejects.toMatchObject({ code: 'expirado' });
    await expect(service.complete('google', { code: 'c', state: transaction.state }, { ...transaction, provider: 'github' }))
      .rejects.toMatchObject({ code: 'expirado' });
    await expect(complete({ code: '' })).rejects.toMatchObject({ code: 'expirado' });
    expect(provider.received).toBeNull();
  });

  test('pessoa cancelou no provedor', async () => {
    await expect(complete({ error: 'access_denied' })).rejects.toMatchObject({ code: 'cancelado' });
  });

  test('falha do provedor vira provedor-indisponivel', async () => {
    provider.fail = true;
    await expect(complete()).rejects.toMatchObject({ code: 'provedor-indisponivel' });
  });

  test('provedor não configurado não começa', () => {
    expect(() => service.begin('github')).toThrow(/não está disponível/);
  });
});
