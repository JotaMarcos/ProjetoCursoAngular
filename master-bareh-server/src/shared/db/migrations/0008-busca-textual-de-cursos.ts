import { sql, type Kysely } from 'kysely';

// Busca textual nativa do PostgreSQL (ADR 0016). Duas configurações, ambas sem acento:
// - mb_portugues: reduz ao radical ("cursos" encontra "curso");
// - mb_simples: guarda a palavra inteira, para o prefixo enquanto se digita ("programac" encontra "programação").
// O vetor é coluna gerada: o banco o mantém em todo INSERT e UPDATE, sem trigger nem código na API.
// Nome e código pesam mais (A) que a descrição (B) na ordenação por relevância.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`CREATE EXTENSION IF NOT EXISTS unaccent`.execute(db);
  await sql`CREATE TEXT SEARCH CONFIGURATION mb_portugues (COPY = pg_catalog.portuguese)`.execute(db);
  await sql`
    ALTER TEXT SEARCH CONFIGURATION mb_portugues
    ALTER MAPPING FOR hword, hword_part, word WITH unaccent, portuguese_stem
  `.execute(db);
  await sql`CREATE TEXT SEARCH CONFIGURATION mb_simples (COPY = pg_catalog.simple)`.execute(db);
  await sql`
    ALTER TEXT SEARCH CONFIGURATION mb_simples
    ALTER MAPPING FOR hword, hword_part, word WITH unaccent, simple
  `.execute(db);
  await sql`
    ALTER TABLE courses ADD COLUMN search_vector tsvector GENERATED ALWAYS AS (
      setweight(to_tsvector('mb_portugues'::regconfig, name || ' ' || coalesce(code, '')), 'A') ||
      setweight(to_tsvector('mb_simples'::regconfig, name || ' ' || coalesce(code, '')), 'A') ||
      setweight(to_tsvector('mb_portugues'::regconfig, description), 'B') ||
      setweight(to_tsvector('mb_simples'::regconfig, description), 'B')
    ) STORED
  `.execute(db);
  await sql`CREATE INDEX courses_search_idx ON courses USING gin (search_vector)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP INDEX IF EXISTS courses_search_idx`.execute(db);
  await sql`ALTER TABLE courses DROP COLUMN IF EXISTS search_vector`.execute(db);
  await sql`DROP TEXT SEARCH CONFIGURATION IF EXISTS mb_simples`.execute(db);
  await sql`DROP TEXT SEARCH CONFIGURATION IF EXISTS mb_portugues`.execute(db);
  await sql`DROP EXTENSION IF EXISTS unaccent`.execute(db);
}
