import { describe, expect, test } from 'vitest';

import { expandDatabaseUrl, loadAdminEnv, loadApiEnv, loadDatabaseEnv } from '../../src/config/env.js';

const pg = { PGHOST: 'localhost', PGDATABASE: 'cursos', PGUSER: 'app', PGPASSWORD: 'segredo' };
const api = { ...pg, PERSONAL_DATA_SECRET: 'x'.repeat(43) };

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
    expect(loadApiEnv({ ...api, ALLOWED_ORIGINS: ' Master-Bareh.netlify.app , outro.example ' }).ALLOWED_ORIGINS)
      .toEqual(['master-bareh.netlify.app', 'outro.example']);
  });

  test('vazio por padrão', () => {
    expect(loadApiEnv(api).ALLOWED_ORIGINS).toEqual([]);
  });

  test('recusa esquema, porta ou curinga', () => {
    expect(() => loadApiEnv({ ...api, ALLOWED_ORIGINS: 'https://site.netlify.app' })).toThrow(/sem https/);
    expect(() => loadApiEnv({ ...api, ALLOWED_ORIGINS: 'site.netlify.app:443' })).toThrow(/sem https/);
    expect(() => loadApiEnv({ ...api, ALLOWED_ORIGINS: '*.netlify.app' })).toThrow(/sem https/);
  });
});

describe('dados pessoais (ADR 0020)', () => {
  test('a API não sobe sem PERSONAL_DATA_SECRET ou com segredo curto', () => {
    expect(() => loadApiEnv(pg)).toThrow(/PERSONAL_DATA_SECRET/);
    expect(() => loadApiEnv({ ...pg, PERSONAL_DATA_SECRET: 'curto' })).toThrow(/32 caracteres/);
  });
});

describe('admin inicial e conta demo (ADRs 0019 e 0021)', () => {
  const admin = { ADMIN_EMAIL: 'admin@cursos.test', ADMIN_PASSWORD: 'senha-ficticia-de-teste-123' };

  test('nome de usuário do admin em minúsculas; demo desligada por padrão', () => {
    const env = loadAdminEnv({ ...admin, ADMIN_USERNAME: 'Master-Bareh-Admin' });
    expect(env).toMatchObject({ ADMIN_USERNAME: 'master-bareh-admin', DEMO_ACCOUNTS: 'off', DEMO_STUDENT_USERNAME: 'aluno-master-bareh' });
  });

  test('nome de usuário fora da regra é recusado', () => {
    expect(() => loadAdminEnv({ ...admin, ADMIN_USERNAME: 'admin master' })).toThrow(/ADMIN_USERNAME/);
  });

  test('demo ligada sem senha não derruba o setup; senha curta é recusada', () => {
    expect(loadAdminEnv({ DEMO_ACCOUNTS: 'on' }).DEMO_STUDENT_PASSWORD).toBeUndefined();
    expect(() => loadAdminEnv({ DEMO_ACCOUNTS: 'on', DEMO_STUDENT_PASSWORD: 'curta' })).toThrow();
    expect(loadAdminEnv({ DEMO_ACCOUNTS: 'on', DEMO_STUDENT_PASSWORD: 'Toor@321' }).DEMO_STUDENT_PASSWORD).toBe('Toor@321');
  });
});
describe('provedores de login (ADR 0022)', () => {
  test('vazio conta como ausente; ID e segredo vão juntos; PUBLIC_URL obrigatória com provedor', () => {
    expect(loadApiEnv({ ...api, GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', PUBLIC_URL: '' }).GOOGLE_CLIENT_ID).toBeUndefined();
    expect(() => loadApiEnv({ ...api, PUBLIC_URL: 'https://site.test', GOOGLE_CLIENT_ID: 'g' })).toThrow(/GOOGLE_CLIENT_SECRET/);
    expect(() => loadApiEnv({ ...api, GITHUB_CLIENT_ID: 'h', GITHUB_CLIENT_SECRET: 's' })).toThrow(/PUBLIC_URL/);
    const env = loadApiEnv({ ...api, PUBLIC_URL: 'https://master-bareh.netlify.app', GITHUB_CLIENT_ID: 'h', GITHUB_CLIENT_SECRET: 's' });
    expect(env).toMatchObject({ GITHUB_CLIENT_ID: 'h', MICROSOFT_TENANT: 'consumers' });
  });

  test('PUBLIC_URL sem caminho nem barra no fim', () => {
    expect(() => loadApiEnv({ ...api, PUBLIC_URL: 'https://site.test/' })).toThrow(/sem barra/);
    expect(() => loadApiEnv({ ...api, PUBLIC_URL: 'site.test' })).toThrow(/PUBLIC_URL/);
  });
});