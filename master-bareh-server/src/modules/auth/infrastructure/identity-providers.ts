import type { AuthorizationRequest, ExternalIdentity, IdentityProvider } from '../application/ports.js';
import type { ProviderId } from '../domain/user.js';

type Fetch = typeof fetch;

export interface ProviderCredentials {
  clientId: string;
  clientSecret: string;
  /** Endereço público de retorno: <PUBLIC_URL>/api/auth/oauth/<provedor>/callback. */
  redirectUri: string;
}

/** Tenant das contas pessoais da Microsoft (Outlook.com, Hotmail, Live). */
export const MICROSOFT_CONSUMERS_TENANT_ID = '9188040d-6c67-4c5b-b112-36a304b66dad';
const CLOCK_SKEW_SECONDS = 120;

async function readJson(response: Response, step: string): Promise<Record<string, unknown>> {
  if (!response.ok) {
    // Só o status: o corpo pode ecoar o código ou o segredo do cliente.
    throw new Error(`${step} respondeu HTTP ${response.status}`);
  }
  return await response.json() as Record<string, unknown>;
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  const payload = token.split('.')[1];
  if (!payload) {
    throw new Error('id_token em formato inválido');
  }
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
}

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);

interface OidcConfig {
  id: Extract<ProviderId, 'google' | 'microsoft'>;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  acceptsIssuer(issuer: string): boolean;
  extraParams: Record<string, string>;
  /** E-mail garantido pelo provedor para estas declarações. */
  emailVerified(claims: Record<string, unknown>): boolean;
  email(claims: Record<string, unknown>): string | null;
}

/**
 * OpenID Connect (Google e Microsoft). O id_token chega direto do token endpoint, por TLS e com
 * autenticação do cliente; por isso a assinatura pode ser dispensada e o emissor validado pelo TLS
 * (OpenID Connect Core 1.0, 3.1.3.7, item 6). As demais declarações são conferidas: iss, aud, exp e nonce.
 */
export class OidcIdentityProvider implements IdentityProvider {
  readonly id: ProviderId;

  constructor(private readonly config: OidcConfig, private readonly credentials: ProviderCredentials, private readonly fetchFn: Fetch = fetch) {
    this.id = config.id;
  }

  authorizationUrl({ state, nonce, codeChallenge }: AuthorizationRequest): string {
    const url = new URL(this.config.authorizationEndpoint);
    url.search = new URLSearchParams({
      response_type: 'code',
      client_id: this.credentials.clientId,
      redirect_uri: this.credentials.redirectUri,
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      ...this.config.extraParams
    }).toString();
    return url.toString();
  }

  async identify(code: string, codeVerifier: string, nonce: string, signal: AbortSignal): Promise<ExternalIdentity> {
    const tokens = await readJson(await this.fetchFn(this.config.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.credentials.redirectUri,
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        code_verifier: codeVerifier
      }),
      signal
    }), 'token endpoint');

    const idToken = text(tokens['id_token']);
    if (!idToken) {
      throw new Error('token endpoint não devolveu id_token');
    }
    const claims = decodeJwtPayload(idToken);
    const audience = claims['aud'];
    const audiences = Array.isArray(audience) ? audience : [audience];
    const expiresAt = typeof claims['exp'] === 'number' ? claims['exp'] : 0;
    if (!this.config.acceptsIssuer(String(claims['iss'] ?? ''))) {
      throw new Error('id_token de outro emissor');
    }
    if (!audiences.includes(this.credentials.clientId)) {
      throw new Error('id_token para outro cliente');
    }
    if (expiresAt + CLOCK_SKEW_SECONDS < Date.now() / 1000) {
      throw new Error('id_token vencido');
    }
    if (claims['nonce'] !== nonce) {
      throw new Error('nonce diferente');
    }
    const subject = text(claims['sub']);
    if (!subject) {
      throw new Error('id_token sem sub');
    }
    return {
      provider: this.id,
      subject,
      email: this.config.email(claims)?.toLowerCase() ?? null,
      emailVerified: this.config.emailVerified(claims),
      name: text(claims['name'])
    };
  }
}

export function googleProvider(credentials: ProviderCredentials, fetchFn?: Fetch): IdentityProvider {
  return new OidcIdentityProvider({
    id: 'google',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    acceptsIssuer: issuer => issuer === 'https://accounts.google.com' || issuer === 'accounts.google.com',
    // Deixa escolher a conta quando há mais de uma no navegador.
    extraParams: { prompt: 'select_account' },
    emailVerified: claims => claims['email_verified'] === true || claims['email_verified'] === 'true',
    email: claims => text(claims['email'])
  }, credentials, fetchFn);
}

/**
 * Microsoft. Com o tenant "consumers" (padrão), só contas pessoais (Outlook.com, Hotmail, Live):
 * o e-mail é da própria Microsoft e conta como verificado. Em tenants de organizações o e-mail é
 * editável pelo administrador do tenant e não é tratado como verificado (evita o ataque "nOAuth").
 */
export function microsoftProvider(credentials: ProviderCredentials, tenant = 'consumers', fetchFn?: Fetch): IdentityProvider {
  const base = `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0`;
  const issuerPattern = /^https:\/\/login\.microsoftonline\.com\/([0-9a-f-]{36})\/v2\.0$/;
  return new OidcIdentityProvider({
    id: 'microsoft',
    authorizationEndpoint: `${base}/authorize`,
    tokenEndpoint: `${base}/token`,
    acceptsIssuer: issuer => {
      const tenantId = issuerPattern.exec(issuer)?.[1];
      if (!tenantId) return false;
      if (tenant === 'consumers') return tenantId === MICROSOFT_CONSUMERS_TENANT_ID;
      return /^[0-9a-f-]{36}$/.test(tenant) ? tenantId === tenant : true;
    },
    extraParams: { prompt: 'select_account' },
    emailVerified: claims => claims['tid'] === MICROSOFT_CONSUMERS_TENANT_ID,
    email: claims => text(claims['email']) ?? (text(claims['preferred_username'])?.includes('@') ? text(claims['preferred_username']) : null)
  }, credentials, fetchFn);
}

/** GitHub: OAuth 2.0 sem OpenID Connect; identidade pela API, com o e-mail principal verificado. */
export class GitHubIdentityProvider implements IdentityProvider {
  readonly id = 'github' as const;

  constructor(private readonly credentials: ProviderCredentials, private readonly fetchFn: Fetch = fetch) {}

  authorizationUrl({ state, codeChallenge }: AuthorizationRequest): string {
    const url = new URL('https://github.com/login/oauth/authorize');
    url.search = new URLSearchParams({
      client_id: this.credentials.clientId,
      redirect_uri: this.credentials.redirectUri,
      scope: 'read:user user:email',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256'
    }).toString();
    return url.toString();
  }

  async identify(code: string, codeVerifier: string, _nonce: string, signal: AbortSignal): Promise<ExternalIdentity> {
    const tokens = await readJson(await this.fetchFn('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        code,
        redirect_uri: this.credentials.redirectUri,
        code_verifier: codeVerifier
      }),
      signal
    }), 'token endpoint');
    const accessToken = text(tokens['access_token']);
    if (!accessToken) {
      throw new Error(`GitHub não devolveu access_token (${text(tokens['error']) ?? 'sem código de erro'})`);
    }

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'master-bareh'
    };
    // As duas consultas em paralelo: cabem no mesmo orçamento de tempo.
    const [user, emails] = await Promise.all([
      this.fetchFn('https://api.github.com/user', { headers, signal }).then(response => readJson(response, 'GitHub /user')),
      this.fetchFn('https://api.github.com/user/emails', { headers, signal }).then(async response => {
        if (!response.ok) throw new Error(`GitHub /user/emails respondeu HTTP ${response.status}`);
        return await response.json() as { email?: unknown; primary?: unknown; verified?: unknown }[];
      })
    ]);

    const id = user['id'];
    if (typeof id !== 'number' && typeof id !== 'string') {
      throw new Error('GitHub /user sem id');
    }
    const primary = emails.find(item => item.primary === true && item.verified === true);
    return {
      provider: 'github',
      subject: String(id),
      email: text(primary?.email)?.toLowerCase() ?? null,
      emailVerified: Boolean(primary),
      name: text(user['name']) ?? text(user['login'])
    };
  }
}

export interface IdentityProviderSettings {
  PUBLIC_URL?: string | undefined;
  GOOGLE_CLIENT_ID?: string | undefined;
  GOOGLE_CLIENT_SECRET?: string | undefined;
  MICROSOFT_CLIENT_ID?: string | undefined;
  MICROSOFT_CLIENT_SECRET?: string | undefined;
  MICROSOFT_TENANT: string;
  GITHUB_CLIENT_ID?: string | undefined;
  GITHUB_CLIENT_SECRET?: string | undefined;
}

/** Só os provedores com ID e segredo configurados; a tela de entrada mostra apenas esses botões. */
export function createIdentityProviders(env: IdentityProviderSettings): IdentityProvider[] {
  const credentials = (provider: ProviderId, clientId?: string, clientSecret?: string): ProviderCredentials | null =>
    env.PUBLIC_URL && clientId && clientSecret
      ? { clientId, clientSecret, redirectUri: `${env.PUBLIC_URL}/api/auth/oauth/${provider}/callback` }
      : null;
  const google = credentials('google', env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET);
  const microsoft = credentials('microsoft', env.MICROSOFT_CLIENT_ID, env.MICROSOFT_CLIENT_SECRET);
  const github = credentials('github', env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET);
  return [
    ...(google ? [googleProvider(google)] : []),
    ...(microsoft ? [microsoftProvider(microsoft, env.MICROSOFT_TENANT)] : []),
    ...(github ? [new GitHubIdentityProvider(github)] : [])
  ];
}