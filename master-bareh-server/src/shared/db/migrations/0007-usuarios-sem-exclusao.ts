import { sql, type Kysely } from 'kysely';

// Usuários são desativados, nunca excluídos: a autoria em courses e audit_log depende disso,
// e é o que dispensa índice nas FKs created_by, updated_by e actor_id. TRUNCATE não dispara
// trigger de linha e continua disponível para os testes.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    CREATE FUNCTION users_no_delete() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      RAISE EXCEPTION 'users não aceita DELETE: desative o usuário (active = false)';
    END;
    $$
  `.execute(db);
  await sql`
    CREATE TRIGGER users_no_delete BEFORE DELETE ON users
    FOR EACH ROW EXECUTE FUNCTION users_no_delete()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP TRIGGER IF EXISTS users_no_delete ON users`.execute(db);
  await sql`DROP FUNCTION IF EXISTS users_no_delete()`.execute(db);
}
