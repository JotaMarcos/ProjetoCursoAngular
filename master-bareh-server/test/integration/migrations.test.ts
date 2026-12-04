import { sql } from 'kysely';
import { NO_MIGRATIONS } from 'kysely/migration';
import { afterAll, beforeAll, expect, test } from 'vitest';

import * as sampleCourses from '../../src/shared/db/migrations/0013-remover-cursos-de-exemplo.js';
import { assertMigrationSucceeded, createMigrator } from '../../src/shared/db/migrator.js';
import { startTestDatabase, stopTestDatabase, testCipher, type TestDatabase } from '../support/postgres.js';

let testDb: TestDatabase;

beforeAll(async () => { testDb = await startTestDatabase(); });
afterAll(async () => { await stopTestDatabase(testDb); });

const tables = async () => (await sql<{ table_name: string }>`
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' AND table_name NOT LIKE 'kysely_%'
  ORDER BY table_name
`.execute(testDb.db)).rows.map(row => row.table_name);

const courseCount = async () =>
  Number((await testDb.db.selectFrom('courses').select(eb => eb.fn.countAll<number>().as('count')).executeTakeFirstOrThrow()).count);

test('aplica todas as migrations: 8 categorias e catálogo sem os cursos de exemplo', async () => {
  expect(await tables()).toEqual(['audit_log', 'categories', 'courses', 'enrollments', 'lessons', 'sessions', 'user_identities', 'users', 'youtube_channels']);
  expect(await courseCount()).toBe(0);
  expect(await testDb.db.selectFrom('categories').select('slug').orderBy('position').execute()).toHaveLength(8);
});

test('0013 retira só os cursos de exemplo; o down devolve os 16 com categoria', async () => {
  const own = await testDb.db.insertInto('courses')
    .values({ name: 'Curso próprio', description: 'Oferecido pela equipe.', price: 0, rating: 5, code: 'PROPRIO-1', image_url: '/assets/images/x.png' } as never)
    .returning('id')
    .executeTakeFirstOrThrow();

  await sampleCourses.down(testDb.db);
  expect(await courseCount()).toBe(17);
  const uncategorized = await testDb.db.selectFrom('courses').select('id').where('category_id', 'is', null).where('code', '<>', 'PROPRIO-1').execute();
  expect(uncategorized).toEqual([]);

  await sampleCourses.up(testDb.db);
  expect((await testDb.db.selectFrom('courses').select('code').execute()).map(row => row.code)).toEqual(['PROPRIO-1']);
  await testDb.db.deleteFrom('courses').where('id', '=', own.id).execute();
});

test('todas as migrations são reversíveis: desfaz tudo e aplica de novo', async () => {
  const migrator = createMigrator(testDb.db, testCipher);
  // NO_MIGRATIONS desfaz todas, inclusive a 0001, sem depender da quantidade.
  assertMigrationSucceeded(await migrator.migrateTo(NO_MIGRATIONS));
  expect(await tables()).toEqual([]);
  const functions = await sql<{ proname: string }>`
    SELECT proname FROM pg_proc WHERE pronamespace = 'public'::regnamespace
  `.execute(testDb.db);
  expect(functions.rows).toEqual([]);

  assertMigrationSucceeded(await migrator.migrateToLatest());
  expect(await tables()).toEqual(['audit_log', 'categories', 'courses', 'enrollments', 'lessons', 'sessions', 'user_identities', 'users', 'youtube_channels']);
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
    .values({ username: 'excluir', name_encrypted: 'x', email_encrypted: 'x', email_hash: Buffer.alloc(32, 1), password_hash: 'x', role: 'editor' })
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
  await insert({ code: 'XLF-1212' });
  await expect(insert({ code: 'xlf-1212' })).rejects.toThrow(/courses_code_key/);
  await testDb.db.deleteFrom('courses').where('code', '=', 'XLF-1212').execute();
});

test('0009 cifra os e-mails existentes, cria o nome de usuário e tira o e-mail da auditoria; o down devolve o e-mail', async () => {
  const migrator = createMigrator(testDb.db, testCipher);
  await sql`TRUNCATE users, sessions, audit_log RESTART IDENTITY CASCADE`.execute(testDb.db);
  assertMigrationSucceeded(await migrator.migrateTo('0008-busca-textual-de-cursos'));

  await sql`INSERT INTO users (email, password_hash, role) VALUES ('João.Silva@Cursos.test', 'x', 'admin'), ('joao.silva@outro.test', 'x', 'editor')`.execute(testDb.db);
  await sql`INSERT INTO audit_log (action, entity, entity_id, changes) VALUES ('create', 'user', 1, '{"email": "joão.silva@cursos.test", "role": "admin"}')`.execute(testDb.db);
  assertMigrationSucceeded(await migrator.migrateToLatest());

  const rows = await testDb.db.selectFrom('users').selectAll().orderBy('id').execute();
  expect(rows.map(row => row.username)).toEqual(['joao-silva', 'joao-silva-2']);
  expect(testCipher.decrypt(rows[0]!.email_encrypted, 'users.email')).toBe('joão.silva@cursos.test');
  expect(rows[0]!.email_hash.equals(testCipher.emailIndex('joão.silva@cursos.test'))).toBe(true);
  expect(JSON.stringify(rows)).not.toMatch(/cursos\.test|outro\.test/);
  const audit = await testDb.db.selectFrom('audit_log').select('changes').executeTakeFirstOrThrow();
  expect(audit.changes).toEqual({ role: 'admin', emailRemoved: true });

  assertMigrationSucceeded(await migrator.migrateTo('0008-busca-textual-de-cursos'));
  const restored = await sql<{ email: string }>`SELECT email::text AS email FROM users ORDER BY id`.execute(testDb.db);
  expect(restored.rows.map(row => row.email)).toEqual(['joão.silva@cursos.test', 'joao.silva@outro.test']);
  assertMigrationSucceeded(await migrator.migrateToLatest());
});

test('rollback da 0009 é recusado se houver aluno (usuários não são excluídos)', async () => {
  await testDb.db.insertInto('users')
    .values({ username: 'aluna', name_encrypted: 'x', email_encrypted: 'x', email_hash: Buffer.alloc(32, 2), password_hash: 'x', role: 'student' })
    .execute();
  const result = await createMigrator(testDb.db, testCipher).migrateTo('0008-busca-textual-de-cursos');
  expect(result.error).toBeInstanceOf(Error);
  expect(String((result.error as Error).message)).toMatch(/contas de aluno/);
});