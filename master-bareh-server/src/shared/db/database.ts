import { Kysely, PostgresDialect } from 'kysely';
import pg from 'pg';

import type { DatabaseEnv } from '../../config/env.js';
import type { Database } from './schema.js';

// bigint (ids) e numeric (preço, nota) chegam do driver como string; os valores do
// domínio cabem com folga em Number. "date" fica como texto YYYY-MM-DD, sem fuso.
pg.types.setTypeParser(pg.types.builtins.INT8, value => Number(value));
pg.types.setTypeParser(pg.types.builtins.NUMERIC, value => Number(value));
pg.types.setTypeParser(pg.types.builtins.DATE, value => value);

export function createDatabase(env: DatabaseEnv, poolSize = 10): Kysely<Database> {
  const pool = new pg.Pool({
    host: env.PGHOST,
    port: env.PGPORT,
    database: env.PGDATABASE,
    user: env.PGUSER,
    password: env.PGPASSWORD,
    max: poolSize,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    // Consulta presa não segura a conexão indefinidamente.
    statement_timeout: 10_000
  });
  return new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
}
