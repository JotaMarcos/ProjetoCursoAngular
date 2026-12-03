import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { Kysely } from 'kysely';

import { PersonalDataCipher } from '../../src/shared/crypto/personal-data-cipher.js';
import { createDatabase } from '../../src/shared/db/database.js';
import { assertMigrationSucceeded, createMigrator } from '../../src/shared/db/migrator.js';
import type { Database } from '../../src/shared/db/schema.js';

/** Chave só dos testes; a de produção vem de PERSONAL_DATA_SECRET. */
export const testCipher = new PersonalDataCipher('chave-de-teste-dos-dados-pessoais-0123456789');

export interface TestDatabase {
  container: StartedPostgreSqlContainer;
  db: Kysely<Database>;
}

/** Sobe um PostgreSQL 18 real, igual ao de produção, e aplica todas as migrations. */
export async function startTestDatabase(): Promise<TestDatabase> {
  const container = await new PostgreSqlContainer('postgres:18-alpine').start();
  const db = createDatabase({
    PGHOST: container.getHost(),
    PGPORT: container.getPort(),
    PGDATABASE: container.getDatabase(),
    PGUSER: container.getUsername(),
    PGPASSWORD: container.getPassword()
  }, 4);
  assertMigrationSucceeded(await createMigrator(db, testCipher).migrateToLatest());
  return { container, db };
}

export async function stopTestDatabase({ container, db }: TestDatabase): Promise<void> {
  await db.destroy();
  await container.stop();
}
