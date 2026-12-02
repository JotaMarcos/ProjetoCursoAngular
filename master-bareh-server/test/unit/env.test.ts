import { describe, expect, test } from 'vitest';

import { expandDatabaseUrl, loadApiEnv, loadDatabaseEnv } from '../../src/config/env.js';

const pg = { PGHOST: 'localhost', PGDATABASE: 'cursos', PGUSER: 'app', PGPASSWORD: 'segredo' };

describe('DATABASE_URL (Render)', () => {
  test('vira as variáveis PG*, decodificando usuário e senha', () => {
    const env = loadDatabaseEnv({ DATABASE_URL: 'postgresql://mb_user:s%40nha%2F1@dpg-abc-a:5432/master_bareh' });
    expect(env).toEqual({ PGHOST: 'dpg-abc-a', PGPORT: 5432, PGDATABASE: 'master_bareh', PGUSER: 'mb_user', PGPASSWORD: 's@nha/1' });
  });

  test('sem porta na URL, usa a padrão 5432', () => {
    expect(loadDatabaseEnv({ DATABASE_URL: 'postgres://u:p@host/db' }).PGPORT).toBe(5432);
  });

  test('variável PG* explícita tem prioridade sobre a URL', () => {
    expect(loadDatabaseEnv({ DATABASE_URL: 'postgresql://u:p@host/db', PGHOST: 'outro' }).PGHOST).toBe('outro');
  });

  test('URL inválida ou de outro banco falha sem expor a senha', () => {
    expect(() => expandDatabaseUrl({ DATABASE_URL: 'nao é url' })).toThrow(/DATABASE_URL não é uma URL válida/);
    const wrong = () => expandDatabaseUrl({ DATABASE_URL: 'mysql://u:senha-secreta@host/db' });
    expect(wrong).toThrow(/postgresql:\/\//);
    expect(wrong).not.toThrow(/senha-secreta/);
  });
});

describe('ALLOWED_ORIGINS', () => {
  test('lista de domínios separados por vírgula, em minúsculas', () => {
    expect(loadApiEnv({ ...pg, ALLOWED_ORIGINS: ' Master-Bareh.netlify.app , outro.example ' }).ALLOWED_ORIGINS)
      .toEqual(['master-bareh.netlify.app', 'outro.example']);
  });

  test('vazio por padrão', () => {
    expect(loadApiEnv(pg).ALLOWED_ORIGINS).toEqual([]);
  });

  test('recusa esquema, porta ou curinga', () => {
    expect(() => loadApiEnv({ ...pg, ALLOWED_ORIGINS: 'https://site.netlify.app' })).toThrow(/sem https/);
    expect(() => loadApiEnv({ ...pg, ALLOWED_ORIGINS: 'site.netlify.app:443' })).toThrow(/sem https/);
    expect(() => loadApiEnv({ ...pg, ALLOWED_ORIGINS: '*.netlify.app' })).toThrow(/sem https/);
  });
});
