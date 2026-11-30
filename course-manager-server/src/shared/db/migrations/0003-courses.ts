import { sql, type Kysely } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  // Mesmos limites validados na API: o banco é a última barreira.
  await sql`
    CREATE TABLE courses (
      id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name             varchar(120) NOT NULL CHECK (btrim(name) <> ''),
      description      varchar(2000) NOT NULL CHECK (btrim(description) <> ''),
      price            numeric(10, 2) NOT NULL CHECK (price BETWEEN 0 AND 100000),
      rating           numeric(2, 1) NOT NULL CHECK (rating BETWEEN 0 AND 5),
      duration_minutes integer CHECK (duration_minutes BETWEEN 0 AND 100000),
      code             varchar(20) CHECK (code ~ '^[A-Za-z0-9-]+$'),
      release_date     date,
      image_url        varchar(300) NOT NULL,
      created_by       bigint REFERENCES users (id),
      updated_by       bigint REFERENCES users (id),
      created_at       timestamptz NOT NULL DEFAULT now(),
      updated_at       timestamptz NOT NULL DEFAULT now()
    )
  `.execute(db);
  await sql`
    CREATE TRIGGER courses_set_updated_at BEFORE UPDATE ON courses
    FOR EACH ROW EXECUTE FUNCTION set_updated_at()
  `.execute(db);
  // Código único sem diferenciar maiúsculas; cursos sem código não conflitam.
  await sql`CREATE UNIQUE INDEX courses_code_key ON courses (upper(code)) WHERE code IS NOT NULL`.execute(db);
  await sql`CREATE INDEX courses_name_trgm_idx ON courses USING gin (name gin_trgm_ops)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP TABLE IF EXISTS courses`.execute(db);
}
