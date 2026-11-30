import { sql, type Kysely } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`CREATE TYPE user_role AS ENUM ('admin', 'editor')`.execute(db);

  // Usuários não são excluídos, apenas desativados: preserva a autoria na auditoria.
  await sql`
    CREATE TABLE users (
      id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      email           citext NOT NULL UNIQUE CHECK (length(email) BETWEEN 3 AND 254),
      password_hash   text NOT NULL,
      role            user_role NOT NULL,
      active          boolean NOT NULL DEFAULT true,
      failed_attempts smallint NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
      locked_until    timestamptz,
      created_at      timestamptz NOT NULL DEFAULT now(),
      updated_at      timestamptz NOT NULL DEFAULT now()
    )
  `.execute(db);
  await sql`
    CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at()
  `.execute(db);

  // Guarda só o SHA-256 do token: um vazamento da tabela não permite sequestrar sessões.
  await sql`
    CREATE TABLE sessions (
      token_hash   bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
      user_id      bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      created_at   timestamptz NOT NULL DEFAULT now(),
      last_seen_at timestamptz NOT NULL DEFAULT now(),
      expires_at   timestamptz NOT NULL
    )
  `.execute(db);
  await sql`CREATE INDEX sessions_user_id_idx ON sessions (user_id)`.execute(db);
  await sql`CREATE INDEX sessions_expires_at_idx ON sessions (expires_at)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP TABLE IF EXISTS sessions`.execute(db);
  await sql`DROP TABLE IF EXISTS users`.execute(db);
  await sql`DROP TYPE IF EXISTS user_role`.execute(db);
}
