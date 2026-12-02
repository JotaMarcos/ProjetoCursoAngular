import { sql } from 'kysely';
import { NO_MIGRATIONS } from 'kysely/migration';
import { afterAll, beforeAll, expect, test } from 'vitest';

import { assertMigrationSucceeded, createMigrator } from '../../src/shared/db/migrator.js';
import { startTestDatabase, stopTestDatabase, type TestDatabase } from '../support/postgres.js';

let testDb: TestDatabase;

beforeAll(async () => { testDb = await startTestDatabase(); });
afterAll(async () => { await stopTestDatabase(testDb); });

const tables = async () => (await sql<{ table_name: string }>`
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' AND table_name NOT LIKE 'kysely_%'
  ORDER BY table_name
`.execute(testDb.db)).rows.map(row => row.table_name);

test('aplica todas as migrations e carrega os 5 cursos iniciais', async () => {
  expect(await tables()).toEqual(['audit_log', 'courses', 'sessions', 'users']);
  const { count } = await testDb.db.selectFrom('courses').select(eb => eb.fn.countAll<number>().as('count')).executeTakeFirstOrThrow();
  expect(Number(count)).toBe(5);
});

test('todas as migrations são reversíveis: desfaz tudo e aplica de novo', async () => {
  const migrator = createMigrator(testDb.db);
  // NO_MIGRATIONS desfaz todas, inclusive a 0001, sem depender da quantidade.
  assertMigrationSucceeded(await migrator.migrateTo(NO_MIGRATIONS));
  expect(await tables()).toEqual([]);
  const functions = await sql<{ proname: string }>`
    SELECT proname FROM pg_proc WHERE pronamespace = 'public'::regnamespace
  `.execute(testDb.db);
  expect(functions.rows).toEqual([]);

  assertMigrationSucceeded(await migrator.migrateToLatest());
  expect(await tables()).toEqual(['audit_log', 'courses', 'sessions', 'users']);
});

test('a busca de cursos usa o índice GIN do vetor de busca', async () => {
  // Poucas linhas: sem desligar o seqscan o planejador prefere ler a tabela inteira.
  const plan = await testDb.db.transaction().execute(async trx => {
    await sql`SET LOCAL enable_seqscan = off`.execute(trx);
    return sql<{ 'QUERY PLAN': string }>`
      EXPLAIN SELECT id FROM courses
      WHERE search_vector @@ (to_tsquery('mb_simples', 'angul:*') || to_tsquery('mb_portugues', 'angul:*'))
    `.execute(trx);
  });
  expect(plan.rows.map(row => row['QUERY PLAN']).join('\n')).toMatch(/courses_search_idx/);
});

test('audit_log aceita somente INSERT', async () => {
  await sql`INSERT INTO audit_log (action, entity, entity_id) VALUES ('create', 'course', 1)`.execute(testDb.db);
  await expect(sql`UPDATE audit_log SET entity = 'x'`.execute(testDb.db)).rejects.toThrow(/somente INSERT/);
  await expect(sql`DELETE FROM audit_log`.execute(testDb.db)).rejects.toThrow(/somente INSERT/);
});

test('users não aceita DELETE; a desativação continua permitida', async () => {
  const { id } = await testDb.db.insertInto('users')
    .values({ email: 'excluir@cursos.test', password_hash: 'x', role: 'editor' })
    .returning('id')
    .executeTakeFirstOrThrow();
  await expect(testDb.db.deleteFrom('users').where('id', '=', id).execute()).rejects.toThrow(/não aceita DELETE/);
  await testDb.db.updateTable('users').set({ active: false }).where('id', '=', id).execute();
  const row = await testDb.db.selectFrom('users').select('active').where('id', '=', id).executeTakeFirstOrThrow();
  expect(row.active).toBe(false);
});

test('constraints do banco barram dado inválido mesmo sem passar pela API', async () => {
  const insert = (values: Record<string, unknown>) => testDb.db.insertInto('courses').values({
    name: 'X', description: 'Y', price: 1, rating: 1, image_url: '/assets/images/x.png', ...values
  } as never).execute();

  await expect(insert({ rating: 6 })).rejects.toThrow(/check constraint/);
  await expect(insert({ price: -1 })).rejects.toThrow(/check constraint/);
  await expect(insert({ code: 'xlf-1212' })).rejects.toThrow(/courses_code_key/);
});
