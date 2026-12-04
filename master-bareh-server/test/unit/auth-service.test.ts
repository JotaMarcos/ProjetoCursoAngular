import { beforeEach, describe, expect, test } from 'vitest';

import { AuthService, hashToken } from '../../src/modules/auth/application/auth-service.js';
import { InMemorySessions, InMemoryUsers, PlainHasher } from './auth-fakes.js';

const PASSWORD = 'senha-correta-123';
const policy = { sessionTtlHours: 8, maxFailedAttempts: 3, lockMinutes: 15, demoUsername: 'aluno-demo' };

describe('AuthService', () => {
  let clock: Date;
  let users: InMemoryUsers;
  let sessions: InMemorySessions;
  let hasher: PlainHasher;
  let auth: AuthService;

  const advance = (minutes: number) => { clock = new Date(clock.getTime() + minutes * 60_000); };

  beforeEach(async () => {
    clock = new Date('2026-12-01T12:00:00Z');
    users = new InMemoryUsers(() => clock);
    sessions = new InMemorySessions(users);
    hasher = new PlainHasher();
    auth = new AuthService(users, sessions, hasher, policy, () => clock);
    await users.create({ username: 'editor', name: 'Editora', email: 'editor@cursos.test', role: 'editor', passwordHash: await hasher.hash(PASSWORD) });
  });

  test('login válido cria sessão, guarda só o hash do token e não devolve o hash da senha', async () => {
    const { token, user, expiresAt } = await auth.login('editor@cursos.test', PASSWORD);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(user).toEqual({ id: 1, username: 'editor', name: 'Editora', email: 'editor@cursos.test', role: 'editor', active: true, demo: false });
    expect(expiresAt.toISOString()).toBe('2026-12-01T20:00:00.000Z');
    expect([...sessions.sessions.keys()]).toEqual([hashToken(token).toString('hex')]);
  });

  test.each([
    ['senha errada', 'editor@cursos.test', 'errada-123456'],
    ['e-mail inexistente', 'ninguem@cursos.test', PASSWORD],
    ['usuário inexistente', 'ninguem', PASSWORD]
  ])('%s: mesma mensagem genérica e sempre calcula um hash (tempo parecido)', async (_caso, login, password) => {
    await expect(auth.login(login, password)).rejects.toMatchObject({ kind: 'unauthorized', message: 'Usuário, e-mail ou senha inválidos.' });
    expect(hasher.verifications).toBe(1);
  });

  test('entra também pelo nome de usuário', async () => {
    await expect(auth.login('editor', PASSWORD)).resolves.toMatchObject({ user: { id: 1, username: 'editor' } });
  });

  test('demo: entra sem senha só na conta marcada como demo e ativa', async () => {
    await expect(auth.loginDemo()).rejects.toMatchObject({ kind: 'not_found' });
    await users.create({ username: 'aluno-demo', name: 'Demo', email: 'aluno-demo@demo.invalid', role: 'student', demo: true, passwordHash: 'x' });
    await expect(auth.loginDemo()).resolves.toMatchObject({ user: { username: 'aluno-demo', role: 'student', demo: true } });
    users.users[1]!.active = false;
    await expect(auth.loginDemo()).rejects.toMatchObject({ kind: 'not_found' });
  });

  test('demo desligada (demoUsername null) não cria sessão', async () => {
    await users.create({ username: 'aluno-demo', name: 'Demo', email: 'aluno-demo@demo.invalid', role: 'student', demo: true, passwordHash: 'x' });
    const off = new AuthService(users, sessions, hasher, { ...policy, demoUsername: null }, () => clock);
    await expect(off.loginDemo()).rejects.toMatchObject({ kind: 'not_found' });
  });

  test('conta comum com o nome da demo não entra sem senha', async () => {
    await users.create({ username: 'aluno-demo', name: 'Outro', email: 'outro@cursos.test', role: 'student', passwordHash: 'x' });
    await expect(auth.loginDemo()).rejects.toMatchObject({ kind: 'not_found' });
  });

  test('bloqueia após o limite de falhas, mesmo com a senha certa, e libera depois do prazo', async () => {
    for (let attempt = 0; attempt < policy.maxFailedAttempts; attempt++) {
      await expect(auth.login('editor@cursos.test', 'errada-123456')).rejects.toMatchObject({ kind: 'unauthorized' });
    }
    await expect(auth.login('editor@cursos.test', PASSWORD)).rejects.toMatchObject({ kind: 'unauthorized' });

    advance(policy.lockMinutes + 1);
    await expect(auth.login('editor@cursos.test', PASSWORD)).resolves.toMatchObject({ user: { id: 1 } });
  });

  test('login com sucesso zera as falhas anteriores', async () => {
    await expect(auth.login('editor@cursos.test', 'errada-123456')).rejects.toThrow();
    await auth.login('editor@cursos.test', PASSWORD);
    expect(users.users[0]!.failedAttempts).toBe(0);
  });

  test('usuário desativado não entra', async () => {
    users.users[0]!.active = false;
    await expect(auth.login('editor@cursos.test', PASSWORD)).rejects.toMatchObject({ kind: 'unauthorized' });
  });

  test('authenticate aceita a sessão, renova o prazo só após 5 minutos e recusa a sessão vencida', async () => {
    const { token } = await auth.login('editor@cursos.test', PASSWORD);

    advance(1);
    expect(await auth.authenticate(token)).toMatchObject({ renewed: false });

    advance(10);
    const renewed = await auth.authenticate(token);
    expect(renewed).toMatchObject({ renewed: true, user: { email: 'editor@cursos.test' } });
    expect(renewed!.expiresAt.toISOString()).toBe('2026-12-01T20:11:00.000Z');

    advance(8 * 60 + 1);
    expect(await auth.authenticate(token)).toBeNull();
  });

  test('authenticate ignora token ausente ou fora do formato, sem consultar o banco', async () => {
    expect(await auth.authenticate(undefined)).toBeNull();
    expect(await auth.authenticate("' OR 1=1 --")).toBeNull();
  });

  test('sessão em uso contínuo termina 7 dias após o login (limite absoluto)', async () => {
    const { token } = await auth.login('editor@cursos.test', PASSWORD);
    // Uso a cada 6 horas: sem o limite, a renovação manteria a sessão para sempre.
    for (let hours = 6; hours < 7 * 24; hours += 6) {
      advance(6 * 60);
      expect(await auth.authenticate(token)).not.toBeNull();
    }
    const last = await auth.authenticate(token);
    expect(last!.expiresAt.toISOString()).toBe('2026-12-08T12:00:00.000Z');
    advance(6 * 60);
    expect(await auth.authenticate(token)).toBeNull();
  });

  test('logout encerra a sessão', async () => {
    const { token } = await auth.login('editor@cursos.test', PASSWORD);
    await auth.logout(token);
    expect(await auth.authenticate(token)).toBeNull();
  });
});
