import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { PgCatalogRepository } from '../../src/modules/courses/infrastructure/pg-catalog-repository.js';
import type { ImportedCourse } from '../../src/modules/courses/domain/youtube.js';
import { createUser, login, startTestApp, type TestApp } from '../support/app.js';
import { startTestDatabase, stopTestDatabase, type TestDatabase } from '../support/postgres.js';

let testDb: TestDatabase;
let app: TestApp;
let repository: PgCatalogRepository;
let admin: string;
let maria: string;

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

const imported = (playlistId: string, overrides: Partial<ImportedCourse> = {}): ImportedCourse => ({
  playlistId,
  name: 'Curso de Java do zero',
  headline: 'Aulas gratuitas do canal DevDojo.',
  description: 'Playlist completa.',
  releaseDate: '2020-05-01',
  imageUrl: 'https://i.ytimg.com/vi/abc/hqdefault.jpg',
  level: 'iniciante',
  category: 'desenvolvimento',
  instructor: 'DevDojo',
  duration: 50,
  lessons: Array.from({ length: 5 }, (_, position) => ({ position, videoId: `video${String(position).padStart(6, '0')}`, title: `Aula ${position + 1}`, duration: 600 })),
  ...overrides
});

const courseIdOf = async (playlistId: string) =>
  (await testDb.db.selectFrom('courses').select('id').where('youtube_playlist_id', '=', playlistId).executeTakeFirstOrThrow()).id;

beforeAll(async () => {
  testDb = await startTestDatabase();
  app = await startTestApp(testDb.db);
  repository = new PgCatalogRepository(testDb.db);
  await createUser(testDb.db, 'admin@cursos.test', 'admin');
  await createUser(testDb.db, 'maria@cursos.test', 'student');
  admin = await login(app.baseUrl, 'admin');
  maria = await login(app.baseUrl, 'maria');
});

afterAll(async () => {
  await app.close();
  await stopTestDatabase(testDb);
});

beforeEach(async () => {
  await sql`TRUNCATE enrollments, audit_log, lessons`.execute(testDb.db);
  await sql`DELETE FROM courses WHERE youtube_playlist_id IS NOT NULL`.execute(testDb.db);
  await sql`DELETE FROM youtube_channels`.execute(testDb.db);
});

const saveDevDojo = () => repository.saveChannel({ channelId: 'UCjF0OccBT05WxsJb2zNkL4g', title: 'DevDojo', url: 'https://www.youtube.com/@devdojo' });

describe('catálogo do YouTube', () => {
  test('curso importado aparece na vitrine, gratuito, sem nota inventada e com crédito ao canal', async () => {
    const channelId = await saveDevDojo();
    expect(await repository.saveCourse(channelId, imported('PL-java'))).toBe('created');

    const { body } = await call('GET', '/courses?q=java&categoria=desenvolvimento');
    const course = body.items.find((item: Json) => item.source);
    expect(course).toMatchObject({
      name: 'Curso de Java do zero', price: 0, rating: null, instructor: 'DevDojo', level: 'iniciante',
      category: { slug: 'desenvolvimento' },
      source: { kind: 'youtube', channel: 'DevDojo', channelUrl: 'https://www.youtube.com/@devdojo', playlistUrl: 'https://www.youtube.com/playlist?list=PL-java', available: true }
    });
  });

  test('aulas públicas e sem login, na ordem da playlist', async () => {
    const channelId = await saveDevDojo();
    await repository.saveCourse(channelId, imported('PL-java'));
    const { status, body } = await call('GET', `/courses/${await courseIdOf('PL-java')}/lessons`);
    expect(status).toBe(200);
    expect(body).toHaveLength(5);
    expect(body[0]).toEqual({ position: 0, videoId: 'video000000', title: 'Aula 1', duration: 600 });
  });

  test('sincronizar de novo atualiza o curso e troca as aulas, sem duplicar', async () => {
    const channelId = await saveDevDojo();
    await repository.saveCourse(channelId, imported('PL-java'));
    expect(await repository.saveCourse(channelId, imported('PL-java', { name: 'Java do zero (2025)', lessons: imported('x').lessons.slice(0, 5).reverse().map((lesson, position) => ({ ...lesson, position })) }))).toBe('updated');
    const id = await courseIdOf('PL-java');
    expect((await call('GET', `/courses/${id}`)).body.name).toBe('Java do zero (2025)');
    expect((await call('GET', `/courses/${id}/lessons`)).body[0].videoId).toBe('video000004');
  });

  test('playlist retirada some da vitrine e da página, mas quem estava matriculado continua vendo em Meus cursos', async () => {
    const channelId = await saveDevDojo();
    await repository.saveCourse(channelId, imported('PL-java'));
    const id = await courseIdOf('PL-java');
    expect((await call('PUT', `/enrollments/${id}`, maria)).status).toBe(201);

    expect(await repository.retireMissing(channelId, [])).toBe(1);
    expect((await call('GET', `/courses/${id}`)).status).toBe(404);
    expect((await call('GET', `/courses/${id}/lessons`)).status).toBe(404);
    expect((await call('GET', '/courses?q=java')).body.items.some((item: Json) => item.id === id)).toBe(false);
    expect((await call('GET', '/enrollments', maria)).body[0].course.source.available).toBe(false);

    const audit = await testDb.db.selectFrom('audit_log').select(['action', 'changes']).where('entity_id', '=', id).orderBy('id').execute();
    expect(audit.map(entry => entry.action)).toEqual(['create', 'update']);
  });

  test('dados com mais de 30 dias sem atualização saem do catálogo (política do YouTube)', async () => {
    const channelId = await saveDevDojo();
    await repository.saveCourse(channelId, imported('PL-java'));
    const id = await courseIdOf('PL-java');
    await sql`UPDATE courses SET synced_at = now() - interval '31 days' WHERE id = ${id}`.execute(testDb.db);
    expect((await call('GET', `/courses/${id}`)).status).toBe(404);
    const dev = (await call('GET', '/categories')).body.find((category: Json) => category.slug === 'desenvolvimento');
    // Sem cursos de exemplo (0013): o único curso da categoria venceu e não conta.
    expect(dev.courseCount).toBe(0);
  });

  test('curso importado não pode ser editado nem excluído pela plataforma', async () => {
    const channelId = await saveDevDojo();
    await repository.saveCourse(channelId, imported('PL-java'));
    const id = await courseIdOf('PL-java');
    const edit = await call('PUT', `/courses/${id}`, admin, { name: 'Outro', description: 'x', price: 10, rating: 5 });
    expect(edit.status).toBe(409);
    expect((await call('DELETE', `/courses/${id}`, admin)).status).toBe(409);
  });

  test('sem avaliação, o curso importado fica depois dos avaliados na ordem por avaliação', async () => {
    const channelId = await saveDevDojo();
    await repository.saveCourse(channelId, imported('PL-java'));
    const { body } = await call('GET', '/courses?sort=avaliacao&pageSize=50');
    expect(body.items.at(-1).source).not.toBeNull();
  });

  test('lastSync acompanha a última rodada completa', async () => {
    expect(await repository.lastSync()).toBeNull();
    const channelId = await saveDevDojo();
    await repository.markChannelSynced(channelId);
    expect(await repository.lastSync()).toBeInstanceOf(Date);
  });
});
