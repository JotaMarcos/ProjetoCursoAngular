// Executado pelo serviço "migrate" do docker compose, com o usuário dono do schema.
// Uso: node dist/cli/setup.js           aplica as migrations pendentes e garante o primeiro admin
//      node dist/cli/setup.js down      desfaz a última migration (rollback)
import { loadAdminEnv, loadDatabaseEnv } from '../config/env.js';
import { UserService } from '../modules/auth/application/user-service.js';
import { PgSessionStore } from '../modules/auth/infrastructure/pg-session-store.js';
import { PgUserRepository } from '../modules/auth/infrastructure/pg-user-repository.js';
import { ScryptPasswordHasher } from '../modules/auth/infrastructure/scrypt-password-hasher.js';
import { createDatabase } from '../shared/db/database.js';
import { assertMigrationSucceeded, createMigrator } from '../shared/db/migrator.js';
import { createLogger } from '../shared/logger.js';

const logger = createLogger(process.env['LOG_LEVEL'] ?? 'info');
// Migrations podem reescrever tabelas: limite maior que o da API.
const db = createDatabase(loadDatabaseEnv(), 1, 60_000);
const rollback = process.argv[2] === 'down';

try {
  const admin = loadAdminEnv();
  const migrator = createMigrator(db);
  const result = rollback ? await migrator.migrateDown() : await migrator.migrateToLatest();
  for (const migration of result.results ?? []) {
    logger.info({ migration: migration.migrationName, direction: migration.direction, status: migration.status }, 'Migration');
  }
  assertMigrationSucceeded(result);
  logger.info('Banco de dados atualizado');

  if (!rollback && admin.ADMIN_EMAIL && admin.ADMIN_PASSWORD) {
    const users = new UserService(new PgUserRepository(db), new PgSessionStore(db), new ScryptPasswordHasher());
    const created = await users.ensureAdmin(admin.ADMIN_EMAIL.toLowerCase(), admin.ADMIN_PASSWORD);
    logger.info(created ? 'Administrador inicial criado' : 'Administrador inicial já existe; nada alterado');
  }
} catch (error) {
  logger.error({ err: error }, 'Falha ao preparar o banco de dados');
  process.exitCode = 1;
} finally {
  await db.destroy();
}
