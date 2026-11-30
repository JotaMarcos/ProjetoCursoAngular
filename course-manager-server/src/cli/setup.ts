// Executado pelo serviço "migrate" do docker compose, com o usuário dono do schema.
// Uso: node dist/cli/setup.js           aplica as migrations pendentes
//      node dist/cli/setup.js down      desfaz a última migration (rollback)
import { loadDatabaseEnv } from '../config/env.js';
import { createDatabase } from '../shared/db/database.js';
import { assertMigrationSucceeded, createMigrator } from '../shared/db/migrator.js';
import { createLogger } from '../shared/logger.js';

const logger = createLogger(process.env['LOG_LEVEL'] ?? 'info');
const db = createDatabase(loadDatabaseEnv(), 1);

try {
  const migrator = createMigrator(db);
  const result = process.argv[2] === 'down' ? await migrator.migrateDown() : await migrator.migrateToLatest();
  for (const migration of result.results ?? []) {
    logger.info({ migration: migration.migrationName, direction: migration.direction, status: migration.status }, 'Migration');
  }
  assertMigrationSucceeded(result);
  logger.info('Banco de dados atualizado');
} catch (error) {
  logger.error({ err: error }, 'Falha ao preparar o banco de dados');
  process.exitCode = 1;
} finally {
  await db.destroy();
}
