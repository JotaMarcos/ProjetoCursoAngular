import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { up as seedCourses } from '../../src/shared/db/migrations/0005-seed-courses.js';
import { createUser, login, startTestApp, TEST_PASSWORD, type TestApp } from '../support/app.js';
import { startTestDatabase, stopTestDatabase, type TestDatabase } from '../support/postgres.js';

const course = { name: 'Angular: Signals', description: 'Curso de Signals.', price: 19.9, rating: 4 };

let testDb: TestDatabase;
let app: TestApp;
let adminCookie: string;
let editorCookie: string;

type JsonResponse = Omit<Response, 'json'> & { json(): Promise<any> };

const call = (method: string, path: string, options: { body?: unknown; cookie?: string; headers?: Record<string, string> } = {}): Promise<JsonResponse> =>
  fetch(`${app.baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(options.cookie ? { Cookie: options.cookie } : {}),
      ...options.headers
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });

beforeAll(async () => {
  testDb = await startTestDatabase();
  app = await startTestApp(testDb.db);
});

afterAll(async () => {
  await app.close();
  await stopTestDatabase(testDb);
});

// Cada teste começa com um admin (id 1), um editor (id 2) e os 5 cursos iniciais.
beforeEach(async () => {
  await sql`TRUNCATE users, sessions, courses, audit_log RESTART IDENTITY CASCADE`.execute(testDb.db);
  await seedCourses(testDb.db);
  await createUser(testDb.db, 'admin@cursos.test', 'admin');
  await createUser(testDb.db, 'editor@cursos.test', 'editor');
  adminCookie = await login(app.baseUrl, 'admin@cursos.test');
  editorCookie = await login(app.baseUrl, 'Editor@Cursos.test');
});

describe('login, sessão e logout', () => {
  test('cookie HttpOnly e SameSite=Strict; /auth/me devolve o usuário sem dados sensíveis', async () => {
    const response = await call('POST', '/auth/login', { body: { email: 'admin@cursos.test', password: TEST_PASSWORD } });
    expect(response.status).toBe(200);
    const cookie = response.headers.get('set-cookie')!;
    expect(cookie).toMatch(/^mb_session=[A-Za-z0-9_-]{43};/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\//);

    const me = await call('GET', '/auth/me', { cookie: cookie.split(';')[0] });
    expect(await me.json()).toEqual({ id: 1, email: 'admin@cursos.test', role: 'admin', active: true });
  });

  test('o banco guarda só o hash do token, nunca o token', async () => {
    const token = adminCookie.split('=')[1]!;
    const rows = await testDb.db.selectFrom('sessions').select('token_hash').execute();
    expect(rows.every(row => row.token_hash.length === 32 && !row.token_hash.toString().includes(token))).toBe(true);
  });

  test('senha errada e e-mail inexistente: mesma resposta 401 genérica', async () => {
    const wrong = await call('POST', '/auth/login', { body: { email: 'admin@cursos.test', password: 'errada-123456' } });
    const unknown = await call('POST', '/auth/login', { body: { email: 'ninguem@cursos.test', password: 'errada-123456' } });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(await wrong.json()).toEqual(await unknown.json());
  });

  test('bloqueia a conta após 3 falhas (limite do teste), mesmo com a senha certa', async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      await call('POST', '/auth/login', { body: { email: 'editor@cursos.test', password: 'errada-123456' } });
    }
    const blocked = await call('POST', '/auth/login', { body: { email: 'editor@cursos.test', password: TEST_PASSWORD } });
    expect(blocked.status).toBe(401);
    const row = await testDb.db.selectFrom('users').select(['locked_until', 'failed_attempts']).where('id', '=', 2).executeTakeFirstOrThrow();
    expect(row.locked_until!.getTime()).toBeGreaterThan(Date.now() + 14 * 60_000);
    expect(row.failed_attempts).toBe(0);
  });

  test('login sem e-mail válido retorna 400', async () => {
    expect((await call('POST', '/auth/login', { body: { email: 'nao-e-email', password: 'x' } })).status).toBe(400);
  });

  test('logout encerra a sessão no servidor e apaga o cookie', async () => {
    const response = await call('POST', '/auth/logout', { cookie: editorCookie });
    expect(response.status).toBe(204);
    expect(response.headers.get('set-cookie')).toMatch(/mb_session=;.*Expires=Thu, 01 Jan 1970/);
    expect((await call('GET', '/auth/me', { cookie: editorCookie })).status).toBe(401);
  });

  test('cookie forjado ou revogado é recusado e removido', async () => {
    const response = await call('GET', '/auth/me', { cookie: `mb_session=${'a'.repeat(43)}` });
    expect(response.status).toBe(401);
    expect(response.headers.get('set-cookie')).toMatch(/mb_session=;/);
  });
});

describe('permissões nos cursos', () => {
  test('leitura é pública', async () => {
    expect((await call('GET', '/courses')).status).toBe(200);
    expect((await call('GET', '/courses/1')).status).toBe(200);
  });

  test('sem login: cadastrar, editar e excluir retornam 401', async () => {
    expect((await call('POST', '/courses', { body: course })).status).toBe(401);
    expect((await call('PUT', '/courses/1', { body: course })).status).toBe(401);
    expect((await call('DELETE', '/courses/1')).status).toBe(401);
  });

  test('editor cadastra e edita, mas não exclui (403)', async () => {
    expect((await call('POST', '/courses', { body: course, cookie: editorCookie })).status).toBe(201);
    expect((await call('PUT', '/courses/1', { body: course, cookie: editorCookie })).status).toBe(200);
    const denied = await call('DELETE', '/courses/1', { cookie: editorCookie });
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({ error: 'Seu perfil não permite esta ação.' });
  });

  test('admin exclui', async () => {
    expect((await call('DELETE', '/courses/1', { cookie: adminCookie })).status).toBe(204);
  });

  test('autoria e auditoria: quem criou, o que mudou e o curso excluído inteiro', async () => {
    const created = await (await call('POST', '/courses', { body: course, cookie: editorCookie })).json();
    await call('PUT', `/courses/${created.id}`, { body: { ...course, price: 29.9 }, cookie: editorCookie });
    await call('DELETE', `/courses/${created.id}`, { cookie: adminCookie, headers: { 'X-Request-Id': 'exclusao-1' } });

    const log = await testDb.db.selectFrom('audit_log').selectAll().where('entity', '=', 'course').orderBy('id').execute();
    expect(log.map(entry => [entry.action, entry.actor_id])).toEqual([['create', 2], ['update', 2], ['delete', 1]]);
    expect(log[1]!.changes).toEqual({ price: { from: 19.9, to: 29.9 } });
    expect(log[2]!.changes).toMatchObject({ id: created.id, name: course.name });
    expect(log[2]!.request_id).toBe('exclusao-1');
  });

  test('created_by e updated_by gravados no curso', async () => {
    await call('PUT', '/courses/1', { body: course, cookie: editorCookie });
    const row = await testDb.db.selectFrom('courses').select(['created_by', 'updated_by']).where('id', '=', 1).executeTakeFirstOrThrow();
    expect(row).toEqual({ created_by: null, updated_by: 2 });
  });
});

describe('gestão de usuários (admin)', () => {
  test('editor e visitante não acessam /users', async () => {
    expect((await call('GET', '/users')).status).toBe(401);
    expect((await call('GET', '/users', { cookie: editorCookie })).status).toBe(403);
  });

  test('admin lista e cria usuário, sem expor hash de senha', async () => {
    const created = await call('POST', '/users', { cookie: adminCookie, body: { email: 'Novo@Cursos.test', password: 'senha-nova-12345', role: 'editor' } });
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({ id: 3, email: 'novo@cursos.test', role: 'editor', active: true });
    const entry = await testDb.db.selectFrom('audit_log').selectAll()
      .where('entity', '=', 'user').where('action', '=', 'create').where('entity_id', '=', 3)
      .executeTakeFirstOrThrow();
    expect([entry.actor_id, entry.changes]).toEqual([1, { email: 'novo@cursos.test', role: 'editor' }]);

    const list = await (await call('GET', '/users', { cookie: adminCookie })).json();
    expect(list).toHaveLength(3);
    expect(JSON.stringify(list)).not.toMatch(/password|scrypt/);
  });

  test('senha curta e e-mail repetido são recusados', async () => {
    expect((await call('POST', '/users', { cookie: adminCookie, body: { email: 'curta@cursos.test', password: 'curta', role: 'editor' } })).status).toBe(400);
    expect((await call('POST', '/users', { cookie: adminCookie, body: { email: 'editor@cursos.test', password: 'senha-nova-12345', role: 'editor' } })).status).toBe(409);
  });

  test('desativar encerra a sessão aberta do usuário na hora', async () => {
    const response = await call('PATCH', '/users/2', { cookie: adminCookie, body: { active: false } });
    expect(await response.json()).toMatchObject({ id: 2, active: false });
    expect((await call('GET', '/auth/me', { cookie: editorCookie })).status).toBe(401);
    expect((await call('POST', '/auth/login', { body: { email: 'editor@cursos.test', password: TEST_PASSWORD } })).status).toBe(401);
  });

  test('redefinir a senha troca o acesso e fica na auditoria sem o hash', async () => {
    await call('PATCH', '/users/2', { cookie: adminCookie, body: { password: 'senha-redefinida-1' } });
    expect((await call('POST', '/auth/login', { body: { email: 'editor@cursos.test', password: TEST_PASSWORD } })).status).toBe(401);
    expect((await call('POST', '/auth/login', { body: { email: 'editor@cursos.test', password: 'senha-redefinida-1' } })).status).toBe(200);

    const entry = await testDb.db.selectFrom('audit_log').selectAll().where('entity', '=', 'user').where('action', '=', 'update').executeTakeFirstOrThrow();
    expect(entry.changes).toEqual({ passwordReset: true });
  });

  test('admin não pode se desativar (409)', async () => {
    expect((await call('PATCH', '/users/1', { cookie: adminCookie, body: { active: false } })).status).toBe(409);
  });
});

describe('CSRF', () => {
  test('requisição de escrita com Origin de outro site é recusada, mesmo com cookie válido', async () => {
    const response = await call('DELETE', '/courses/1', { cookie: adminCookie, headers: { Origin: 'https://site-malicioso.example' } });
    expect(response.status).toBe(403);
    expect((await call('GET', '/courses/1')).status).toBe(200);
  });

  test('mesma origem é aceita', async () => {
    const response = await call('DELETE', '/courses/1', { cookie: adminCookie, headers: { Origin: 'http://127.0.0.1:4200' } });
    expect(response.status).toBe(204);
  });

  test('origem listada em ALLOWED_ORIGINS (proxy do Netlify) é aceita; subdomínio parecido não', async () => {
    const evil = await call('POST', '/auth/logout', { headers: { Origin: 'https://site-confiavel.test.evil.example' } });
    expect(evil.status).toBe(403);
    const lookalike = await call('POST', '/auth/logout', { headers: { Origin: 'https://evil-site-confiavel.test' } });
    expect(lookalike.status).toBe(403);
    const trusted = await call('POST', '/auth/logout', { headers: { Origin: 'https://site-confiavel.test' } });
    expect(trusted.status).toBe(204);
  });
});
