import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { down as restoreSampleCourses } from '../../src/shared/db/migrations/0013-remover-cursos-de-exemplo.js';
import { createUser, login, startTestApp, type TestApp } from '../support/app.js';
import { startTestDatabase, stopTestDatabase, type TestDatabase } from '../support/postgres.js';

// As 8 categorias das migrations e os 16 cursos de exemplo, devolvidos pelo down da 0013 como massa de dados.
let testDb: TestDatabase;
let app: TestApp;
let maria: string;
let joao: string;
let admin: string;

// Respostas da API nos testes: a forma é conferida pelas asserções.
type Json = any;

const call = async (method: string, path: string, cookie?: string, body?: unknown): Promise<{ status: number; body: Json }> => {
  const response = await fetch(`${app.baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
};

beforeAll(async () => {
  testDb = await startTestDatabase();
  await restoreSampleCourses(testDb.db);
  app = await startTestApp(testDb.db);
  // Uma vez só: TRUNCATE em users levaria junto os cursos (created_by), com CASCADE.
  await createUser(testDb.db, 'maria@cursos.test', 'student');
  await createUser(testDb.db, 'joao@cursos.test', 'student');
  await createUser(testDb.db, 'admin@cursos.test', 'admin');
  maria = await login(app.baseUrl, 'maria');
  joao = await login(app.baseUrl, 'joao');
  admin = await login(app.baseUrl, 'admin');
});

afterAll(async () => {
  await app.close();
  await stopTestDatabase(testDb);
});

beforeEach(async () => {
  await sql`TRUNCATE enrollments, audit_log`.execute(testDb.db);
});

const idOf = async (code: string) =>
  (await testDb.db.selectFrom('courses').select('id').where(sql<boolean>`upper(code) = ${code}`).executeTakeFirstOrThrow()).id;

describe('vitrine', () => {
  test('categorias em ordem, com ícone e quantidade de cursos', async () => {
    const { body } = await call('GET', '/categories');
    expect(body).toHaveLength(8);
    expect(body[0]).toMatchObject({ slug: 'desenvolvimento', name: 'Desenvolvimento', icon: 'fa-code', courseCount: 7 });
    expect(body.find((category: Json) => category.slug === 'dados')).toMatchObject({ courseCount: 2 });
  });

  test('curso traz categoria, nível, instrutor, subtítulo e alunos', async () => {
    const { body } = await call('GET', `/courses/${await idOf('MB-DAD-301')}`);
    expect(body).toMatchObject({
      name: 'SQL avançado com PostgreSQL', level: 'avancado', instructor: 'Equipe Master Bareh',
      category: { slug: 'dados', name: 'Dados e análise' }, students: 0
    });
    expect(body.headline).toContain('Consultas analíticas');
  });

  test('filtros por categoria e nível se combinam com a busca', async () => {
    const dados = await call('GET', '/courses?category=dados');
    expect(dados.body.total).toBe(2);
    const iniciante = await call('GET', '/courses?category=dados&level=iniciante');
    expect(iniciante.body.items.map((course: Json) => course.name)).toEqual(['Planilhas para análise de dados']);
    expect((await call('GET', '/courses?q=angular&level=avancado')).body.items.map((course: Json) => course.name)).toEqual(['Angular: Animations']);
    expect((await call('GET', '/courses?category=nao-existe')).body.total).toBe(0);
  });

  test('ordens: menor preço começa pelos gratuitos; recentes pela data de lançamento', async () => {
    const cheap = (await call('GET', '/courses?sort=menor-preco&pageSize=3')).body.items;
    expect(cheap.every((course: Json) => course.price === 0)).toBe(true);
    const recent = (await call('GET', '/courses?sort=recentes&pageSize=1')).body.items;
    expect(recent[0].name).toBe('SQL avançado com PostgreSQL');
  });

  test('nível ou ordem desconhecidos: 400', async () => {
    expect((await call('GET', '/courses?level=mestre')).status).toBe(400);
    expect((await call('GET', '/courses?sort=aleatorio')).status).toBe(400);
  });

  test('populares: o curso com mais alunos vem primeiro', async () => {
    const id = await idOf('MB-FIN-101');
    await call('PUT', `/enrollments/${id}`, maria);
    await call('PUT', `/enrollments/${id}`, joao);
    const first = (await call('GET', '/courses?pageSize=1')).body.items[0];
    expect(first).toMatchObject({ id, students: 2 });
  });
});

describe('matrículas', () => {
  test('sem login: 401', async () => {
    expect((await call('GET', '/enrollments')).status).toBe(401);
    expect((await call('PUT', '/enrollments/1')).status).toBe(401);
  });

  test('matricular é idempotente (201 e depois 200) e aparece em Meus cursos', async () => {
    const id = await idOf('MB-TI-101');
    const first = await call('PUT', `/enrollments/${id}`, maria);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ progress: 0, completedAt: null, course: { id, name: 'Informática básica para o trabalho', students: 1 } });
    expect((await call('PUT', `/enrollments/${id}`, maria)).status).toBe(200);
    const mine = await call('GET', '/enrollments', maria);
    expect(mine.body).toHaveLength(1);
  });

  test('progresso: 100 conclui, abaixo reabre, fora de 0 a 100 é recusado', async () => {
    const id = await idOf('MB-PRO-101');
    await call('PUT', `/enrollments/${id}`, maria);
    const done = await call('PATCH', `/enrollments/${id}`, maria, { progress: 100 });
    expect(done.body.completedAt).not.toBeNull();
    expect((await call('PATCH', `/enrollments/${id}`, maria, { progress: 40 })).body).toMatchObject({ progress: 40, completedAt: null });
    expect((await call('PATCH', `/enrollments/${id}`, maria, { progress: 101 })).status).toBe(400);
    expect((await call('PATCH', `/enrollments/${id}`, maria, { progress: 12.5 })).status).toBe(400);
  });

  test('ninguém vê nem altera a matrícula de outra pessoa', async () => {
    const id = await idOf('MB-DEV-101');
    await call('PUT', `/enrollments/${id}`, maria);
    expect((await call('GET', '/enrollments', joao)).body).toEqual([]);
    expect((await call('PATCH', `/enrollments/${id}`, joao, { progress: 90 })).status).toBe(404);
    expect((await call('DELETE', `/enrollments/${id}`, joao)).status).toBe(404);
  });

  test('cancelar: 204 e depois 404; curso inexistente: 404', async () => {
    const id = await idOf('MB-DEV-101');
    await call('PUT', `/enrollments/${id}`, maria);
    expect((await call('DELETE', `/enrollments/${id}`, maria)).status).toBe(204);
    expect((await call('DELETE', `/enrollments/${id}`, maria)).status).toBe(404);
    expect((await call('PUT', '/enrollments/99999', maria)).status).toBe(404);
  });

  test('excluir o curso remove as matrículas dele', async () => {
    const { body: created } = await call('POST', '/courses', admin, { name: 'Curso temporário', description: 'd', price: 0, rating: 4 });
    await call('PUT', `/enrollments/${created.id}`, maria);
    expect((await call('DELETE', `/courses/${created.id}`, admin)).status).toBe(204);
    expect((await call('GET', '/enrollments', maria)).body).toEqual([]);
  });
});

describe('cadastro com os campos da vitrine', () => {
  test('categoria, nível, instrutor e subtítulo; categoria inexistente: 404', async () => {
    const course = { name: 'Excel essencial', description: 'd', price: 10, rating: 4, categoryId: 4, level: 'iniciante', instructor: 'Ana', headline: 'Do zero às fórmulas.' };
    const created = await call('POST', '/courses', admin, course);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ category: { id: 4, slug: 'dados' }, level: 'iniciante', instructor: 'Ana', students: 0 });
    expect((await call('POST', '/courses', admin, { ...course, name: 'Outro', categoryId: 999 })).status).toBe(404);

    const edited = await call('PUT', `/courses/${created.body.id}`, admin, { ...course, level: 'avancado', categoryId: null });
    expect(edited.body).toMatchObject({ level: 'avancado', category: null });
    const log = await testDb.db.selectFrom('audit_log').select('changes').where('action', '=', 'update').executeTakeFirstOrThrow();
    expect(Object.keys(log.changes as object).sort()).toEqual(['category', 'level']);
  });
});
