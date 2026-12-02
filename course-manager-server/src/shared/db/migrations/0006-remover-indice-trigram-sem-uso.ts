import { sql, type Kysely } from 'kysely';

// A busca por nome é feita no navegador; nenhuma consulta da API usa este índice, que só
// encarece cada INSERT e UPDATE. Reversível: o down recria o índice exatamente como estava.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`DROP INDEX IF EXISTS courses_name_trgm_idx`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`CREATE INDEX courses_name_trgm_idx ON courses USING gin (name gin_trgm_ops)`.execute(db);
}
