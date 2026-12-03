// Executado pelo serviço "migrate" do docker compose, com o usuário dono do schema.
// Uso: node dist/cli/setup.js           aplica as migrations pendentes, garante o primeiro admin e a conta demo
//      node dist/cli/setup.js down      desfaz a última migration (rollback)
//      node dist/cli/setup.js reset-admin   aplica as migrations e redefine a senha do admin de ADMIN_EMAIL
//                                           para ADMIN_PASSWORD (recuperação pelo operador; encerra as sessões)
import { loadAdminEnv, loadDatabaseEnv, loadPersonalDataEnv } from '../config/env.js';
import { UserService } from '../modules/auth/application/user-service.js';
import { PgSessionStore } from '../modules/auth/infrastructure/pg-session-store.js';
import { PgUserRepository } from '../modules/auth/infrastructure/pg-user-repository.js';
import { ScryptPasswordHasher } from '../modules/auth/infrastructure/scrypt-password-hasher.js';
import { PersonalDataCipher } from '../shared/crypto/personal-data-cipher.js';
import { createDatabase } from '../shared/db/database.js';
import { assertMigrationSucceeded, createMigrator } from '../shared/db/migrator.js';
import { createLogger } from '../shared/logger.js';

const logger = createLogger(process.env['LOG_LEVEL'] ?? 'info');
// Migrations podem reescrever tabelas: limite maior que o da API.
const db = createDatabase(loadDatabaseEnv(), 1, 60_000);
const rollback = process.argv[2] === 'down';
const resetAdmin = process.argv[2] === 'reset-admin';

const ADMIN_MESSAGES = {
  created: 'Administrador inicial criado',
  unchanged: 'Administrador inicial já existe; nada alterado',
  'username-updated': 'Administrador inicial já existe; nome de usuário atualizado (senha mantida)'
} as const;

try {
  const admin = loadAdminEnv();
  const personalData = loadPersonalDataEnv();
  const cipher = new PersonalDataCipher(personalData.PERSONAL_DATA_SECRET, personalData.PERSONAL_DATA_KEY_ID);
  const migrator = createMigrator(db, cipher);
  const result = rollback ? await migrator.migrateDown() : await migrator.migrateToLatest();
  for (const migration of result.results ?? []) {
    logger.info({ migration: migration.migrationName, direction: migration.direction, status: migration.status }, 'Migration');
  }
  assertMigrationSucceeded(result);
  logger.info('Banco de dados atualizado');

  if (!rollback) {
    const users = new UserService(new PgUserRepository(db, cipher), new PgSessionStore(db, cipher), new ScryptPasswordHasher());
    if (admin.ADMIN_EMAIL && admin.ADMIN_PASSWORD) {
      const status = await users.ensureAdmin({
        email: admin.ADMIN_EMAIL,
        username: admin.ADMIN_USERNAME,
        name: admin.ADMIN_NAME,
        password: admin.ADMIN_PASSWORD
      });
      logger.info({ username: admin.ADMIN_USERNAME }, ADMIN_MESSAGES[status]);
      if (resetAdmin) {
        if (!await users.resetAdminPassword(admin.ADMIN_EMAIL, admin.ADMIN_PASSWORD)) {
          throw new Error('ADMIN_EMAIL não pertence a um administrador.');
        }
        logger.info({ username: admin.ADMIN_USERNAME }, 'Senha do administrador redefinida; sessões encerradas');
      }
    } else if (resetAdmin) {
      throw new Error('reset-admin exige ADMIN_EMAIL e ADMIN_PASSWORD.');
    }
    if (admin.DEMO_ACCOUNTS === 'on' && !admin.DEMO_STUDENT_PASSWORD) {
      logger.warn('DEMO_ACCOUNTS=on sem DEMO_STUDENT_PASSWORD: conta de demonstração não criada');
    }
    if (admin.DEMO_ACCOUNTS === 'on' && admin.DEMO_STUDENT_PASSWORD) {
      const status = await users.ensureDemoStudent({ username: admin.DEMO_STUDENT_USERNAME, password: admin.DEMO_STUDENT_PASSWORD });
      logger.info({ username: admin.DEMO_STUDENT_USERNAME }, status === 'created' ? 'Conta de demonstração criada' : 'Conta de demonstração já existe');
    }
  }
} catch (error) {
  logger.error({ err: error }, 'Falha ao preparar o banco de dados');
  process.exitCode = 1;
} finally {
  await db.destroy();
}
