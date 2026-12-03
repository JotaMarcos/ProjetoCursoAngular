import { describe, expect, test, vi } from 'vitest';

import {
  createIdentityProviders,
  GitHubIdentityProvider,
  googleProvider,
  MICROSOFT_CONSUMERS_TENANT_ID,
  microsoftProvider
} from '../../src/modules/auth/infrastructure/identity-providers.js';

const credentials = { clientId: 'cliente-1', clientSecret: 'segredo-1', redirectUri: 'https://site.test/api/auth/oauth/google/callback' };
const request = { state: 's'.repeat(43), nonce: 'n'.repeat(43), codeChallenge: 'c'.repeat(43) };
const signal = new AbortController().signal;

const jwt = (claims: Record<string, unknown>) =>
  ['eyJhbGciOiJSUzI1NiJ9', Buffer.from(JSON.stringify(claims)).toString('base64url'), 'assinatura'].join('.');
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const future = () => Math.floor(Date.now() / 1000) + 600;

describe('Google (OpenID Connect)', () => {
  const claims = { iss: 'https://accounts.google.com', aud: 'cliente-1', exp: future(), nonce: request.nonce, sub: '1234', email: 'Maria@Gmail.com', email_verified: true, name: 'Maria' };

  test('URL de autorização com PKCE S256, state, nonce e escopos mínimos', () => {
    const url = new URL(googleProvider(credentials).authorizationUrl(request));
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      response_type: 'code', client_id: 'cliente-1', redirect_uri: credentials.redirectUri, scope: 'openid email profile',
      state: request.state, nonce: request.nonce, code_challenge: request.codeChallenge, code_challenge_method: 'S256'
    });
  });

  test('troca o código com o verifier e lê a identidade do id_token', async () => {
    const fetchFn = vi.fn(async () => json({ id_token: jwt(claims), access_token: 'a' }));
    const identity = await googleProvider(credentials, fetchFn).identify('codigo', 'verificador', request.nonce, signal);
    expect(identity).toEqual({ provider: 'google', subject: '1234', email: 'maria@gmail.com', emailVerified: true, name: 'Maria' });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://oauth2.googleapis.com/token');
    expect(Object.fromEntries(init.body as URLSearchParams)).toMatchObject({ code: 'codigo', code_verifier: 'verificador', grant_type: 'authorization_code' });
  });

  test.each([
    ['emissor', { iss: 'https://outro.test' }],
    ['audiência', { aud: 'outro-cliente' }],
    ['validade', { exp: 1 }],
    ['nonce', { nonce: 'outro' }],
    ['sub', { sub: '' }]
  ])('recusa id_token com %s errado', async (_caso, change) => {
    const fetchFn = vi.fn(async () => json({ id_token: jwt({ ...claims, ...change }) }));
    await expect(googleProvider(credentials, fetchFn).identify('c', 'v', request.nonce, signal)).rejects.toThrow();
  });

  test('erro HTTP do provedor não expõe o corpo da resposta', async () => {
    const fetchFn = vi.fn(async () => json({ error: 'invalid_grant', segredo: 'segredo-1' }, 400));
    await expect(googleProvider(credentials, fetchFn).identify('c', 'v', request.nonce, signal)).rejects.toThrow(/^token endpoint respondeu HTTP 400$/);
  });
});

describe('Microsoft', () => {
  const issuer = `https://login.microsoftonline.com/${MICROSOFT_CONSUMERS_TENANT_ID}/v2.0`;
  const claims = { iss: issuer, tid: MICROSOFT_CONSUMERS_TENANT_ID, aud: 'cliente-1', exp: future(), nonce: request.nonce, sub: 'ms-1', preferred_username: 'joao@outlook.com', name: 'João' };

  test('conta pessoal (consumers): e-mail do Outlook conta como verificado', async () => {
    const fetchFn = vi.fn(async () => json({ id_token: jwt(claims) }));
    const identity = await microsoftProvider(credentials, 'consumers', fetchFn).identify('c', 'v', request.nonce, signal);
    expect(identity).toMatchObject({ subject: 'ms-1', email: 'joao@outlook.com', emailVerified: true });
    expect((fetchFn.mock.calls[0] as unknown as [string])[0]).toBe('https://login.microsoftonline.com/consumers/oauth2/v2.0/token');
  });

  test('com consumers, id_token de tenant de organização é recusado', async () => {
    const other = '11111111-2222-3333-4444-555555555555';
    const fetchFn = vi.fn(async () => json({ id_token: jwt({ ...claims, iss: `https://login.microsoftonline.com/${other}/v2.0`, tid: other }) }));
    await expect(microsoftProvider(credentials, 'consumers', fetchFn).identify('c', 'v', request.nonce, signal)).rejects.toThrow(/emissor/);
  });

  test('em tenant de organização, o e-mail não é tratado como verificado', async () => {
    const other = '11111111-2222-3333-4444-555555555555';
    const fetchFn = vi.fn(async () => json({ id_token: jwt({ ...claims, iss: `https://login.microsoftonline.com/${other}/v2.0`, tid: other, email: 'x@empresa.test' }) }));
    const identity = await microsoftProvider(credentials, 'common', fetchFn).identify('c', 'v', request.nonce, signal);
    expect(identity.emailVerified).toBe(false);
  });
});

describe('GitHub', () => {
  const routes = (emails: unknown[]) => vi.fn(async (url: string | URL | Request) => {
    switch (String(url)) {
      case 'https://github.com/login/oauth/access_token': return json({ access_token: 'gho_token', token_type: 'bearer' });
      case 'https://api.github.com/user': return json({ id: 42, login: 'maria-dev', name: null });
      case 'https://api.github.com/user/emails': return json(emails);
      default: return json({}, 404);
    }
  });

  test('usa o e-mail principal verificado e o login como nome quando não há nome', async () => {
    const fetchFn = routes([{ email: 'outro@x.test', primary: false, verified: true }, { email: 'Maria@Dev.test', primary: true, verified: true }]);
    const identity = await new GitHubIdentityProvider(credentials, fetchFn).identify('c', 'v', '', signal);
    expect(identity).toEqual({ provider: 'github', subject: '42', email: 'maria@dev.test', emailVerified: true, name: 'maria-dev' });
  });

  test('sem e-mail principal verificado, devolve sem e-mail', async () => {
    const identity = await new GitHubIdentityProvider(credentials, routes([{ email: 'm@x.test', primary: true, verified: false }])).identify('c', 'v', '', signal);
    expect(identity).toMatchObject({ email: null, emailVerified: false });
  });

  test('código recusado pelo GitHub (HTTP 200 com error) falha', async () => {
    const fetchFn = vi.fn(async () => json({ error: 'bad_verification_code' }));
    await expect(new GitHubIdentityProvider(credentials, fetchFn).identify('c', 'v', '', signal)).rejects.toThrow(/bad_verification_code/);
  });
});

describe('createIdentityProviders', () => {
  test('só liga provedor com ID, segredo e PUBLIC_URL; monta o endereço de retorno', () => {
    const providers = createIdentityProviders({
      PUBLIC_URL: 'https://master-bareh.netlify.app', MICROSOFT_TENANT: 'consumers',
      GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's', GITHUB_CLIENT_ID: 'h'
    });
    expect(providers.map(provider => provider.id)).toEqual(['google']);
    expect(providers[0]!.authorizationUrl(request)).toContain(encodeURIComponent('https://master-bareh.netlify.app/api/auth/oauth/google/callback'));
    expect(createIdentityProviders({ MICROSOFT_TENANT: 'consumers', GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's' })).toEqual([]);
  });
});
