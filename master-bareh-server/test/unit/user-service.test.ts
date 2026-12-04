import { beforeEach, describe, expect, test } from 'vitest';

import { AuthService } from '../../src/modules/auth/application/auth-service.js';
import { UserService } from '../../src/modules/auth/application/user-service.js';
import { permissions, suggestUsername, type User } from '../../src/modules/auth/domain/user.js';
import type { Actor } from '../../src/shared/actor.js';
import { InMemorySessions, InMemoryUsers, PlainHasher } from './auth-fakes.js';

const PASSWORD = 'senha-correta-123';
const admin: Actor = { userId: 1, requestId: null };
const ADMIN = { email: 'admin@cursos.test', username: 'master-bareh-admin', name: 'Administração', password: PASSWORD };
const editorInput = { username: 'editora', name: 'Editora', email: 'editor@cursos.test', password: PASSWORD, role: 'editor' as const };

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
    await service.ensureAdmin(ADMIN);
  });

  test('ensureAdmin cria o admin só uma vez e nunca troca a senha', async () => {
    expect(await service.ensureAdmin({ ...ADMIN, password: 'outra-senha-123' })).toBe('unchanged');
    expect(await service.list()).toEqual([
      { id: 1, username: 'master-bareh-admin', name: 'Administração', email: 'admin@cursos.test', role: 'admin', active: true, demo: false }
    ]);
    await expect(auth.login('master-bareh-admin', PASSWORD)).resolves.toMatchObject({ user: { role: 'admin' } });
  });

  test('ensureAdmin com outro nome de usuário só atualiza o nome', async () => {
    expect(await service.ensureAdmin({ ...ADMIN, username: 'novo-admin', password: 'outra-senha-123' })).toBe('username-updated');
    await expect(auth.login('novo-admin', PASSWORD)).resolves.toMatchObject({ user: { id: 1 } });
  });

  test('cria editor com a senha em hash e recusa e-mail ou nome de usuário repetido', async () => {
    const editor = await service.create(editorInput, admin);
    expect(editor.role).toBe('editor');
    expect(users.users[1]!.passwordHash).not.toBe(PASSWORD);
    await expect(service.create({ ...editorInput, username: 'outro' }, admin)).rejects.toMatchObject({ kind: 'conflict' });
    await expect(service.create({ ...editorInput, email: 'outro@cursos.test' }, admin))
      .rejects.toMatchObject({ kind: 'conflict', message: /nome de usuário/ });
  });

  test('cadastro próprio sempre cria aluno', async () => {
    const student = await service.register({ username: 'maria', name: 'Maria', email: 'Maria@Gmail.com', password: PASSWORD });
    expect(student).toMatchObject({ role: 'student', email: 'maria@gmail.com', demo: false });
  });

  test('admin não pode desativar a si mesmo nem trocar o próprio perfil', async () => {
    await expect(service.update(1, { active: false }, admin)).rejects.toMatchObject({ kind: 'conflict' });
    await expect(service.update(1, { role: 'editor' }, admin)).rejects.toMatchObject({ kind: 'conflict' });
    await expect(service.update(1, { role: 'student' }, admin)).rejects.toMatchObject({ kind: 'conflict' });
  });

  test.each([
    ['desativação', { active: false }],
    ['troca de senha', { password: 'nova-senha-12345' }]
  ])('%s encerra as sessões abertas do usuário', async (_caso, change) => {
    await service.create(editorInput, admin);
    const { token } = await auth.login('editor@cursos.test', PASSWORD);
    await service.update(2, change, admin);
    expect(await auth.authenticate(token)).toBeNull();
  });

  test('alterar usuário inexistente lança "not_found"', async () => {
    await expect(service.update(99, { active: true }, admin)).rejects.toMatchObject({ kind: 'not_found' });
    await expect(service.update(99, { role: 'editor' }, admin)).rejects.toMatchObject({ kind: 'not_found' });
  });

  test('resetAdminPassword troca a senha do admin, encerra as sessões e recusa quem não é admin', async () => {
    const { token } = await auth.login('master-bareh-admin', PASSWORD);
    expect(await service.resetAdminPassword('admin@cursos.test', 'senha-ficticia-de-teste-123')).toBe(true);
    expect(await auth.authenticate(token)).toBeNull();
    await expect(auth.login('master-bareh-admin', 'senha-ficticia-de-teste-123')).resolves.toMatchObject({ user: { role: 'admin' } });
    await service.create(editorInput, admin);
    expect(await service.resetAdminPassword('editor@cursos.test', 'qualquer-senha-123')).toBe(false);
    expect(await service.resetAdminPassword('ninguem@cursos.test', 'qualquer-senha-123')).toBe(false);
  });

  describe('conta de demonstração', () => {
    beforeEach(async () => {
      expect(await service.ensureDemoStudent({ username: 'aluno-master-bareh', password: 'Toor@321' })).toBe('created');
    });

    test('é aluno, marcada como demo, com e-mail reservado e criada uma única vez', async () => {
      expect(await service.ensureDemoStudent({ username: 'aluno-master-bareh', password: 'Toor@321' })).toBe('unchanged');
      expect(await service.ensureDemoStudent({ username: 'aluno-master-bareh' })).toBe('unchanged');
      expect(users.users).toHaveLength(2);
      expect(users.users[1]).toMatchObject({ role: 'student', demo: true, email: 'aluno-master-bareh@demo.invalid' });
      await expect(auth.login('aluno-master-bareh', 'Toor@321')).resolves.toMatchObject({ user: { demo: true } });
    });

    test('a senha segue DEMO_STUDENT_PASSWORD quando ela muda', async () => {
      expect(await service.ensureDemoStudent({ username: 'aluno-master-bareh', password: 'Toor#1234567' })).toBe('password-updated');
      await expect(auth.login('aluno-master-bareh', 'Toor#1234567')).resolves.toMatchObject({ user: { demo: true } });
      await expect(auth.login('aluno-master-bareh', 'Toor@321')).rejects.toMatchObject({ kind: 'unauthorized' });
    });

    test('sem senha no ambiente, a conta nasce mesmo assim e o botão entra', async () => {
      expect(await service.ensureDemoStudent({ username: 'outra-demo' })).toBe('created');
      const demoAuth = new AuthService(users, sessions, new PlainHasher(), { sessionTtlHours: 8, maxFailedAttempts: 5, lockMinutes: 15, demoUsername: 'outra-demo' });
      await expect(demoAuth.loginDemo()).resolves.toMatchObject({ user: { username: 'outra-demo', demo: true } });
    });

    test('nunca toma o nome de usuário de uma conta comum', async () => {
      await service.register({ username: 'aluno-comum', name: 'Aluno', email: 'aluno@gmail.com', password: PASSWORD });
      expect(await service.ensureDemoStudent({ username: 'aluno-comum', password: 'Toor#1234567' })).toBe('taken');
      await expect(auth.login('aluno-comum', PASSWORD)).resolves.toMatchObject({ user: { demo: false } });
    });

    test('não muda de perfil nem de senha, mas pode ser desativada', async () => {
      await expect(service.update(2, { role: 'admin' }, admin)).rejects.toMatchObject({ kind: 'conflict' });
      await expect(service.update(2, { password: 'nova-senha-12345' }, admin)).rejects.toMatchObject({ kind: 'conflict' });
      await expect(service.update(2, { active: false }, admin)).resolves.toMatchObject({ active: false });
    });
  });
});

describe('permissions', () => {
  const user = (role: User['role']): User => ({ id: 1, username: 'x', name: 'X', email: 'x@cursos.test', role, active: true, demo: false });

  test('editor cadastra e edita, mas não exclui nem gerencia usuários', () => {
    expect(permissions.editCourses(user('editor'))).toBe(true);
    expect(permissions.deleteCourses(user('editor'))).toBe(false);
    expect(permissions.manageUsers(user('editor'))).toBe(false);
  });

  test('aluno não edita, não exclui e não gerencia', () => {
    expect(Object.values(permissions).some(check => check(user('student')))).toBe(false);
  });

  test('admin pode tudo', () => {
    expect(Object.values(permissions).every(check => check(user('admin')))).toBe(true);
  });
});

describe('suggestUsername', () => {
  test.each([
    ['joão.silva', 'joao-silva'],
    ['Ana', 'ana'],
    ['a', 'usuario-a'],
    ['...', 'usuario-novo']
  ])('%s vira %s', (source, expected) => {
    expect(suggestUsername(source)).toBe(expected);
  });
});
