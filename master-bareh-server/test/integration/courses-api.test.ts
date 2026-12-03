import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { up as seedCourses } from '../../src/shared/db/migrations/0005-seed-courses.js';
import { createUser, login, startTestApp, type TestApp } from '../support/app.js';
import { startTestDatabase, stopTestDatabase, type TestDatabase } from '../support/postgres.js';

const validCourse = { name: 'Angular: Signals', description: 'Curso de Signals.', price: 19.9, rating: 4 };

let testDb: TestDatabase;
let app: TestApp;
let baseUrl: string;
let adminCookie: string;
let imageSearches: string[];

// As regras de permissão têm testes próprios em auth-api.test.ts; aqui as escritas usam um admin.
beforeAll(async () => {
  testDb = await startTestDatabase();
  const imageFinder = {
    findFor: async (name: string) => {
      imageSearches.push(name);
      return 'https://upload.wikimedia.org/fake.png';
    }
  };
  app = await startTestApp(testDb.db, { imageFinder });
  baseUrl = app.baseUrl;
  await createUser(testDb.db, 'admin@cursos.test', 'admin');
  adminCookie = await login(baseUrl, 'admin@cursos.test');
});

afterAll(async () => {
  await app.close();
  await stopTestDatabase(testDb);
});

// Cada teste parte dos 5 cursos iniciais, com ids 1 a 5.
beforeEach(async () => {
  imageSearches = [];
  await sql`TRUNCATE courses RESTART IDENTITY CASCADE`.execute(testDb.db);
  await seedCourses(testDb.db);
});

// Corpo como "any" só no teste: cada campo é conferido nas asserções.
type JsonResponse = Omit<Response, 'json'> & { json(): Promise<any> };

const send = (method: string, path: string, body?: unknown): Promise<JsonResponse> => fetch(`${baseUrl}/courses${path}`, {
  method,
  headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
  body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body))
});

describe('GET /api/courses', () => {
  const search = async (query: string) => {
    const response = await send('GET', query);
    expect(response.status).toBe(200);
    return response.json();
  };
  const names = (page: { items: { name: string }[] }) => page.items.map(course => course.name);

  test('lista paginada em ordem de nome, com data ISO e preço numérico', async () => {
    const page = await search('?sort=nome');
    expect(page).toMatchObject({ total: 5, page: 1, pageSize: 12 });
    expect(names(page)).toEqual(['Angular: Animations', 'Angular: CLI', 'Angular: Forms', 'Angular: HTTP', 'Angular: Router']);
    expect(page.items[1]).toMatchObject({ id: 1, price: 12.99, rating: 3, duration: 120, releaseDate: '2019-11-02' });
  });

  test('busca textual: prefixo, sem acento, radical e código', async () => {
    expect(names(await search('?q=rout'))).toEqual(['Angular: Router']);
    expect((await search('?q=modulo')).total).toBe(3);
    expect((await search('?q=conhecimentos')).total).toBe(5);
    expect(names(await search('?q=xlf'))).toEqual(['Angular: CLI']);
    expect(names(await search('?q=recursos%20cli'))).toEqual(['Angular: CLI']);
    expect((await search('?q=inexistente')).total).toBe(0);
  });

  test('o índice de busca acompanha a edição do curso', async () => {
    await send('PUT', '/1', { ...validCourse, name: 'Kubernetes na prática' });
    expect(names(await search('?q=kubernetes'))).toEqual(['Kubernetes na prática']);
  });

  test('paginação devolve a fatia pedida e o total', async () => {
    const page = await search('?page=3&pageSize=2&sort=nome');
    expect(page).toMatchObject({ total: 5, page: 3, pageSize: 2 });
    expect(names(page)).toEqual(['Angular: Router']);
  });

  test('texto com operadores de busca não quebra a consulta', async () => {
    expect((await search(`?q=${encodeURIComponent("' & | ! :* <->")}`)).total).toBe(5);
  });

  test('parâmetros fora dos limites retornam 400', async () => {
    expect((await send('GET', '?pageSize=0')).status).toBe(400);
    expect((await send('GET', '?pageSize=51')).status).toBe(400);
    expect((await send('GET', '?page=abc')).status).toBe(400);
    expect((await send('GET', `?q=${'a'.repeat(201)}`)).status).toBe(400);
  });

  test('busca por id existente, inexistente e inválido', async () => {
    expect((await send('GET', '/1')).status).toBe(200);
    expect((await send('GET', '/999')).status).toBe(404);
    expect((await send('GET', '/abc')).status).toBe(400);
  });
});

describe('POST /api/courses', () => {
  test('cria com id gerado pelo banco, descarta campos extras e responde Location', async () => {
    const response = await send('POST', '', { ...validCourse, id: 42, isAdmin: true });
    expect(response.status).toBe(201);
    const created = await response.json();
    expect(created.id).toBe(6);
    expect(created).not.toHaveProperty('isAdmin');
    expect(response.headers.get('location')).toBe('/api/courses/6');
  });

  test('sem imageUrl busca a imagem pelo nome do curso', async () => {
    const created = await (await send('POST', '', validCourse)).json();
    expect(imageSearches).toEqual(['Angular: Signals']);
    expect(created.imageUrl).toBe('https://upload.wikimedia.org/fake.png');
  });

  test('persiste no banco (sobrevive à releitura)', async () => {
    const created = await (await send('POST', '', { ...validCourse, code: 'NEW-1', releaseDate: '2026-01-15' })).json();
    const read = await (await send('GET', `/${created.id}`)).json();
    expect(read).toMatchObject({ code: 'NEW-1', releaseDate: '2026-01-15', price: 19.9 });
  });

  test('rejeita payload inválido com a lista de erros', async () => {
    const response = await send('POST', '', { name: 'x' });
    expect(response.status).toBe(400);
    expect((await response.json()).errors.length).toBeGreaterThan(0);
    expect((await send('POST', '', { ...validCourse, price: '10' })).status).toBe(400);
    expect((await send('POST', '', { ...validCourse, imageUrl: 'javascript:alert(1)' })).status).toBe(400);
    expect((await send('POST', '', [validCourse])).status).toBe(400);
  });

  test('código duplicado (sem diferenciar maiúsculas) retorna 409', async () => {
    const response = await send('POST', '', { ...validCourse, code: 'xlf-1212' });
    expect(response.status).toBe(409);
  });

  test('não sofre prototype pollution', async () => {
    const response = await send('POST', '', `{"__proto__":{"polluted":true},${JSON.stringify(validCourse).slice(1)}`);
    expect(response.status).toBe(201);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });

  test('JSON malformado retorna 400 sem stack trace', async () => {
    const response = await send('POST', '', '{invalido');
    expect(response.status).toBe(400);
    expect(await response.text()).not.toMatch(/at .*\.(js|ts)/);
  });

  test('corpo acima de 10 KB retorna 413', async () => {
    expect((await send('POST', '', { ...validCourse, description: 'a'.repeat(20_000) })).status).toBe(413);
  });
});

describe('PUT e DELETE /api/courses/:id', () => {
  test('PUT atualiza mantendo o id da URL e a imagem atual', async () => {
    const response = await send('PUT', '/2', { ...validCourse, id: 99 });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: 2, name: validCourse.name, imageUrl: '/assets/images/forms.png' });
  });

  test('PUT em id inexistente retorna 404 sem criar registro', async () => {
    expect((await send('PUT', '/999', validCourse)).status).toBe(404);
    expect((await (await send('GET', '')).json()).total).toBe(5);
  });

  test('DELETE remove e depois retorna 404', async () => {
    expect((await send('DELETE', '/3')).status).toBe(204);
    expect((await send('DELETE', '/3')).status).toBe(404);
  });
});

describe('transversais', () => {
  test('cabeçalhos de segurança, X-Request-Id e sem X-Powered-By', async () => {
    const response = await send('GET', '');
    expect(response.headers.get('x-powered-by')).toBeNull();
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-request-id')).toMatch(/^[\w-]+$/);
  });

  test('reaproveita X-Request-Id válido e substitui valor fora do padrão (log injection, CWE-117)', async () => {
    const reused = await fetch(`${baseUrl}/courses`, { headers: { 'X-Request-Id': 'abc-123' } });
    expect(reused.headers.get('x-request-id')).toBe('abc-123');
    const replaced = await fetch(`${baseUrl}/courses`, { headers: { 'X-Request-Id': '<script>' + 'a'.repeat(100) } });
    expect(replaced.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('health live e ready respondem 200 com o banco no ar', async () => {
    expect((await fetch(`${baseUrl}/health/live`)).status).toBe(200);
    expect((await fetch(`${baseUrl}/health/ready`)).status).toBe(200);
  });

  test('rota inexistente retorna 404 em JSON', async () => {
    const response = await fetch(`${baseUrl}/nada`);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Rota não encontrada.' });
  });
});
