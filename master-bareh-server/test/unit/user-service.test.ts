import { beforeEach, describe, expect, test } from 'vitest';

import { AuthService } from '../../src/modules/auth/application/auth-service.js';
import { UserService } from '../../src/modules/auth/application/user-service.js';
import { permissions, type User } from '../../src/modules/auth/domain/user.js';
import type { Actor } from '../../src/shared/actor.js';
import { InMemorySessions, InMemoryUsers, PlainHasher } from './auth-fakes.js';

const PASSWORD = 'senha-correta-123';
const admin: Actor = { userId: 1, requestId: null };

describe('UserService', () => {
  let users: InMemoryUsers;
  let sessions: InMemorySessions;
  let service: UserService;
  let auth: AuthService;

  beforeEach(async () => {
    users = new InMemoryUsers(() => new Date());
    sessions = new InMemorySessions(users);
    const hasher = new PlainHasher();
    service = new UserService(users, sessions, hasher);
    auth = new AuthService(users, sessions, hasher, { sessionTtlHours: 8, maxFailedAttempts: 5, lockMinutes: 15 });
    await service.ensureAdmin('admin@cursos.test', PASSWORD);
  });

  test('ensureAdmin cria o admin só uma vez', async () => {
    expect(await service.ensureAdmin('admin@cursos.test', 'outra-senha-123')).toBe(false);
    expect(await service.list()).toEqual([{ id: 1, email: 'admin@cursos.test', role: 'admin', active: true }]);
  });

  test('cria editor com a senha em hash e recusa e-mail repetido', async () => {
    const editor = await service.create({ email: 'editor@cursos.test', password: PASSWORD, role: 'editor' }, admin);
    expect(editor.role).toBe('editor');
    expect(users.users[1]!.passwordHash).not.toBe(PASSWORD);
    await expect(service.create({ email: 'editor@cursos.test', password: PASSWORD, role: 'editor' }, admin))
      .rejects.toMatchObject({ kind: 'conflict' });
  });

  test('admin não pode desativar a si mesmo nem se rebaixar a editor', async () => {
    await expect(service.update(1, { active: false }, admin)).rejects.toMatchObject({ kind: 'conflict' });
    await expect(service.update(1, { role: 'editor' }, admin)).rejects.toMatchObject({ kind: 'conflict' });
  });

  test.each([
    ['desativação', { active: false }],
    ['troca de senha', { password: 'nova-senha-12345' }]
  ])('%s encerra as sessões abertas do usuário', async (_caso, change) => {
    await service.create({ email: 'editor@cursos.test', password: PASSWORD, role: 'editor' }, admin);
    const { token } = await auth.login('editor@cursos.test', PASSWORD);
    await service.update(2, change, admin);
    expect(await auth.authenticate(token)).toBeNull();
  });

  test('alterar usuário inexistente lança "not_found"', async () => {
    await expect(service.update(99, { active: true }, admin)).rejects.toMatchObject({ kind: 'not_found' });
  });
});

describe('permissions', () => {
  const user = (role: User['role']): User => ({ id: 1, email: 'x@cursos.test', role, active: true });

  test('editor cadastra e edita, mas não exclui nem gerencia usuários', () => {
    expect(permissions.editCourses(user('editor'))).toBe(true);
    expect(permissions.deleteCourses(user('editor'))).toBe(false);
    expect(permissions.manageUsers(user('editor'))).toBe(false);
  });

  test('admin pode tudo', () => {
    expect(Object.values(permissions).every(check => check(user('admin')))).toBe(true);
  });
});
