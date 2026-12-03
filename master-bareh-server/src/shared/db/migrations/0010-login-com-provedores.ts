import { sql, type Kysely } from 'kysely';

// ADR 0022: login com Google, Microsoft e GitHub. Uma conta de provedor aponta para um usuário;
// quem entra só por provedor não tem senha. Nenhum token do provedor é guardado.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`.execute(db);
  await sql`CREATE TYPE identity_provider AS ENUM ('google', 'microsoft', 'github')`.execute(db);
  // Sem ON DELETE: usuários não são excluídos (0007).
  await sql`
    CREATE TABLE user_identities (
      provider   identity_provider NOT NULL,
      subject    varchar(255) NOT NULL CHECK (length(subject) > 0),
      user_id    bigint NOT NULL REFERENCES users (id),
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (provider, subject)
    )
  `.execute(db);
  await sql`CREATE INDEX user_identities_user_id_idx ON user_identities (user_id)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP TABLE IF EXISTS user_identities`.execute(db);
  await sql`DROP TYPE IF EXISTS identity_provider`.execute(db);
  // Contas sem senha recebem um valor que nunca confere com senha alguma: seguem sem acesso por senha.
  await sql`UPDATE users SET password_hash = '!' WHERE password_hash IS NULL`.execute(db);
  await sql`ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL`.execute(db);
}
