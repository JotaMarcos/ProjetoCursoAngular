import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import type { ExternalIdentity, IdentityProvider } from '../../src/modules/auth/application/ports.js';
import { createUser, login, startTestApp, type TestApp } from '../support/app.js';
import { startTestDatabase, stopTestDatabase, type TestDatabase } from '../support/postgres.js';

/** Provedor simulado: a ida devolve a URL com o state; a volta aceita qualquer código. */
const provider: IdentityProvider & { identity: ExternalIdentity } = {
  id: 'google',
  identity: { provider: 'google', subject: 'google-123', email: 'maria@gmail.com', emailVerified: true, name: 'Maria Souza' },
  authorizationUrl: ({ state }) => `https://accounts.google.test/auth?state=${state}`,
  identify: async () => provider.identity
};

let testDb: TestDatabase;
let app: TestApp;

beforeAll(async () => {
  testDb = await startTestDatabase();
  app = await startTestApp(testDb.db, { identityProviders: [provider] });
});

afterAll(async () => {
  await app.close();
  await stopTestDatabase(testDb);
});

beforeEach(async () => {
  provider.identity = { provider: 'google', subject: 'google-123', email: 'maria@gmail.com', emailVerified: true, name: 'Maria Souza' };
  await sql`TRUNCATE users, sessions, user_identities, audit_log RESTART IDENTITY CASCADE`.execute(testDb.db);
});

const get = (path: string, cookie?: string) =>
  fetch(`${app.baseUrl}${path}`, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} });
const cookieNamed = (response: Response, name: string) =>
  response.headers.getSetCookie().find(item => item.startsWith(`${name}=`));

async function start(returnUrl = '/courses') {
  const response = await get(`/auth/oauth/google/start?returnUrl=${encodeURIComponent(returnUrl)}`);
  const state = new URL(response.headers.get('location')!).searchParams.get('state')!;
  return { response, state, cookie: cookieNamed(response, 'mb_oauth')!.split(';')[0]! };
}

describe('login com provedor', () => {
  test('options lista só os provedores configurados', async () => {
    expect(await (await fetch(`${app.baseUrl}/auth/options`)).json()).toMatchObject({ providers: ['google'] });
  });

  test('ida: redireciona ao provedor e grava o cookie da transação (HttpOnly, SameSite=Lax, 10 min)', async () => {
    const { response } = await start();
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toMatch(/^https:\/\/accounts\.google\.test\/auth\?state=[A-Za-z0-9_-]{43}$/);
    const cookie = cookieNamed(response, 'mb_oauth')!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Max-Age=600/);
  });

  test('volta: cria o aluno, abre a sessão, apaga a transação e volta para a página pedida', async () => {
    const { state, cookie } = await start('/course/info/1');
    const callback = await get(`/auth/oauth/google/callback?code=abc&state=${state}`, cookie);
    expect(callback.status).toBe(302);
    expect(callback.headers.get('location')).toBe('/course/info/1');
    expect(cookieNamed(callback, 'mb_oauth')).toMatch(/Expires=Thu, 01 Jan 1970/);
    const session = cookieNamed(callback, 'mb_session')!.split(';')[0]!;

    const me = await (await get('/auth/me', session)).json() as { id: number };
    expect(me).toMatchObject({ username: 'maria-souza', name: 'Maria Souza', email: 'maria@gmail.com', role: 'student' });
    const identity = await testDb.db.selectFrom('user_identities').selectAll().executeTakeFirstOrThrow();
    expect(identity).toMatchObject({ provider: 'google', subject: 'google-123', user_id: me.id });
    const audit = await testDb.db.selectFrom('audit_log').select('changes').executeTakeFirstOrThrow();
    expect(audit.changes).toEqual({ username: 'maria-souza', role: 'student', provider: 'google' });
  });

  test('conta criada por provedor não entra com senha', async () => {
    const { state, cookie } = await start();
    await get(`/auth/oauth/google/callback?code=abc&state=${state}`, cookie);
    const response = await fetch(`${app.baseUrl}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: 'maria@gmail.com', password: 'qualquer-senha' })
    });
    expect(response.status).toBe(401);
  });

  test.each([
    ['sem o cookie da transação', (state: string) => `/auth/oauth/google/callback?code=abc&state=${state}`, false, 'expirado'],
    ['state trocado', () => '/auth/oauth/google/callback?code=abc&state=outro', true, 'expirado'],
    ['pessoa cancelou', (state: string) => `/auth/oauth/google/callback?error=access_denied&state=${state}`, true, 'cancelado']
  ])('%s: volta para /login com o motivo, sem sessão', async (_caso, path, withCookie, reason) => {
    const { state, cookie } = await start();
    const response = await get(path(state), withCookie ? cookie : undefined);
    expect(response.headers.get('location')).toBe(`/login?erro=${reason}`);
    expect(cookieNamed(response, 'mb_session')).toBeUndefined();
  });

  test('sequestro prévio de conta: a senha criada antes com o e-mail da vítima deixa de valer ao ligar o provedor', async () => {
    // Atacante cadastra a conta com o e-mail da vítima (o cadastro não confirma o e-mail) e fica logado.
    await createUser(testDb.db, 'maria@gmail.com', 'student');
    const attacker = await login(app.baseUrl, 'maria@gmail.com');
    expect((await get('/auth/me', attacker)).status).toBe(200);

    // A dona do e-mail entra pelo Google: a conta é ligada e a senha do atacante cai.
    const { state, cookie } = await start();
    const callback = await get(`/auth/oauth/google/callback?code=abc&state=${state}`, cookie);
    const owner = cookieNamed(callback, 'mb_session')!.split(';')[0]!;
    expect((await get('/auth/me', owner)).status).toBe(200);
    expect((await get('/auth/me', attacker)).status).toBe(401);
    await expect(login(app.baseUrl, 'maria@gmail.com')).rejects.toThrow(/401/);

    const audit = await testDb.db.selectFrom('audit_log').select('changes').orderBy('id', 'desc').executeTakeFirstOrThrow();
    expect(audit.changes).toEqual({ identityLinked: 'google', passwordRevoked: true });
  });

  test('e-mail de admin não entra por provedor', async () => {
    await createUser(testDb.db, 'maria@gmail.com', 'admin');
    const { state, cookie } = await start();
    const response = await get(`/auth/oauth/google/callback?code=abc&state=${state}`, cookie);
    expect(response.headers.get('location')).toBe('/login?erro=conta-da-equipe');
  });

  test('provedor não configurado e returnUrl externo', async () => {
    expect((await get('/auth/oauth/github/start')).headers.get('location')).toBe('/login?erro=provedor-indisponivel');
    expect((await get('/auth/oauth/qualquer/start')).headers.get('location')).toBe('/login?erro=provedor-indisponivel');
    const { state, cookie } = await start('https://site-malicioso.example');
    const response = await get(`/auth/oauth/google/callback?code=abc&state=${state}`, cookie);
    expect(response.headers.get('location')).toBe('/courses');
  });
});
