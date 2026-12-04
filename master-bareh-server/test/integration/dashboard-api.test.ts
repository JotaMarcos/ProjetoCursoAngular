import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { down as restoreSampleCourses } from '../../src/shared/db/migrations/0013-remover-cursos-de-exemplo.js';
import { createUser, login, startTestApp, type TestApp } from '../support/app.js';
import { startTestDatabase, stopTestDatabase, type TestDatabase } from '../support/postgres.js';

// Os 16 cursos de exemplo, devolvidos pelo down da 0013; matrículas montadas no beforeAll.
let testDb: TestDatabase;
let app: TestApp;
let admin: string;
let editor: string;
let maria: string;
let joao: string;

type Json = any;

const get = async (path: string, cookie?: string): Promise<{ status: number; body: Json }> => {
  const response = await fetch(`${app.baseUrl}${path}`, { headers: cookie ? { Cookie: cookie } : {} });
  return { status: response.status, body: await response.json() };
};
const put = (path: string, cookie: string, body?: unknown) => fetch(`${app.baseUrl}${path}`, {
  method: body === undefined ? 'PUT' : 'PATCH',
  headers: { 'Content-Type': 'application/json', Cookie: cookie },
  body: body === undefined ? undefined : JSON.stringify(body)
});
const idOf = async (code: string) =>
  (await testDb.db.selectFrom('courses').select('id').where(sql<boolean>`upper(code) = ${code}`).executeTakeFirstOrThrow()).id;

beforeAll(async () => {
  testDb = await startTestDatabase();
  await restoreSampleCourses(testDb.db);
  app = await startTestApp(testDb.db);
  await createUser(testDb.db, 'admin@cursos.test', 'admin');
  await createUser(testDb.db, 'editor@cursos.test', 'editor');
  await createUser(testDb.db, 'maria@cursos.test', 'student');
  await createUser(testDb.db, 'joao@cursos.test', 'student');
  await createUser(testDb.db, 'aluno-demo@demo.invalid', 'student', undefined, true);
  [admin, editor, maria, joao] = [await login(app.baseUrl, 'admin'), await login(app.baseUrl, 'editor'), await login(app.baseUrl, 'maria'), await login(app.baseUrl, 'joao')];

  const financas = await idOf('MB-FIN-101');
  const dados = await idOf('MB-DAD-101');
  await put(`/enrollments/${financas}`, maria);
  await put(`/enrollments/${financas}`, joao);
  await put(`/enrollments/${dados}`, maria);
  await put(`/enrollments/${financas}`, maria, { progress: 100 });
  await put(`/enrollments/${dados}`, maria, { progress: 30 });
});

afterAll(async () => {
  await app.close();
  await stopTestDatabase(testDb);
});

describe('painel do administrador', () => {
  test('só admin: visitante 401, editor e aluno 403', async () => {
    expect((await get('/dashboard/admin')).status).toBe(401);
    expect((await get('/dashboard/admin', editor)).status).toBe(403);
    expect((await get('/dashboard/admin', maria)).status).toBe(403);
  });

  test('totais, período e taxa de conclusão; a conta demo não conta como aluno', async () => {
    const { status, body } = await get('/dashboard/admin?days=7', admin);
    expect(status).toBe(200);
    expect(body.totals).toEqual({ students: 2, staff: 2, courses: 16, enrollments: 3, completions: 1, completionRate: 33.3 });
    expect(body.inPeriod).toEqual({ newStudents: 2, newEnrollments: 3, newCompletions: 1 });
    expect(body.period.days).toBe(7);
  });

  test('série diária com todos os dias do período, inclusive os zerados, e o movimento de hoje', async () => {
    const { body } = await get('/dashboard/admin?days=30', admin);
    expect(body.daily).toHaveLength(30);
    expect(body.daily[0].date).toBe(body.period.from);
    const today = body.daily.at(-1);
    expect(today).toEqual({ date: body.period.to, signups: 2, enrollments: 3, completions: 1 });
    expect(body.daily.slice(0, -1).every((day: Json) => day.signups + day.enrollments + day.completions === 0)).toBe(true);
  });

  test('categorias por matrículas e cursos mais procurados com taxa de conclusão', async () => {
    const { body } = await get('/dashboard/admin', admin);
    expect(body.byCategory).toHaveLength(8);
    expect(body.byCategory.slice(0, 2).map((item: Json) => [item.slug, item.enrollments])).toEqual([['financas', 2], ['dados', 1]]);
    expect(body.topCourses[0]).toMatchObject({ name: 'Finanças pessoais sem complicação', students: 2, completed: 1, completionRate: 50 });
  });

  test('atividade recente com autor e rótulo, sem e-mail nem nome', async () => {
    await fetch(`${app.baseUrl}/courses`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: admin },
      body: JSON.stringify({ name: 'Curso do painel', description: 'd', price: 0, rating: 4 })
    });
    const { body } = await get('/dashboard/admin', admin);
    expect(body.recentActivity[0]).toMatchObject({ actor: 'admin', action: 'create', entity: 'course', label: 'Curso do painel' });
    expect(JSON.stringify(body.recentActivity)).not.toMatch(/@|Nome de/);
  });

  test('curso editado e depois excluído aparece com o último nome, não com o JSON do histórico', async () => {
    const headers = { 'Content-Type': 'application/json', Cookie: admin };
    const created = await (await fetch(`${app.baseUrl}/courses`, { method: 'POST', headers, body: JSON.stringify({ name: 'Rascunho', description: 'd', price: 0, rating: 4 }) })).json() as { id: number };
    await fetch(`${app.baseUrl}/courses/${created.id}`, { method: 'PUT', headers, body: JSON.stringify({ name: 'Rascunho final', description: 'd', price: 0, rating: 4 }) });
    await fetch(`${app.baseUrl}/courses/${created.id}`, { method: 'DELETE', headers });
    const { body } = await get('/dashboard/admin', admin);
    expect(body.recentActivity.slice(0, 3).map((entry: Json) => [entry.action, entry.label])).toEqual([['delete', 'Rascunho final'], ['update', 'Rascunho final'], ['create', 'Rascunho']]);
  });

  test('período fora de 7, 30 ou 90: 400', async () => {
    expect((await get('/dashboard/admin?days=15', admin)).status).toBe(400);
  });
});

describe('painel do aluno', () => {
  test('sem login: 401', async () => {
    expect((await get('/enrollments/summary')).status).toBe(401);
  });

  test('números, continue de onde parou e recomendações das categorias que cursa', async () => {
    const { body } = await get('/enrollments/summary', maria);
    expect(body).toMatchObject({ inProgress: 1, completed: 1, averageProgress: 65 });
    expect(body.continueWith.course.code).toBe('MB-DAD-101');
    expect(body.recommendations).toHaveLength(4);
    // Dados e finanças já cursados: o outro curso de dados vem primeiro; nenhum curso já matriculado aparece.
    expect(body.recommendations[0].code).toBe('MB-DAD-301');
    const codes = body.recommendations.map((course: Json) => course.code);
    expect(codes).not.toContain('MB-DAD-101');
    expect(codes).not.toContain('MB-FIN-101');
  });

  test('cada pessoa vê o próprio resumo', async () => {
    const { body } = await get('/enrollments/summary', joao);
    expect(body).toMatchObject({ inProgress: 1, completed: 0, averageProgress: 0 });
  });
});
