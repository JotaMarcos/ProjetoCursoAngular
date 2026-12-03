import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import { DomainError } from '../../../shared/domain-error.js';
import { ExternalLoginError, suggestUsername, type ProviderId, type User } from '../domain/user.js';
import type { ExternalIdentity, IdentityProvider, UserRepository } from './ports.js';

/** O que precisa voltar com a pessoa do provedor; a camada http guarda num cookie de curta duração. */
export interface OAuthTransaction {
  provider: ProviderId;
  state: string;
  nonce: string;
  codeVerifier: string;
}

export interface CallbackParams {
  code?: string | undefined;
  state?: string | undefined;
  error?: string | undefined;
}

const random = () => randomBytes(32).toString('base64url');
const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const USERNAME_ATTEMPTS = 5;

/**
 * Login com Google, Microsoft e GitHub (ADR 0022): OAuth 2.0 com código de autorização,
 * PKCE (RFC 7636), state contra CSRF e nonce contra reuso do id_token.
 */
export class ExternalLoginService {
  private readonly providers: ReadonlyMap<ProviderId, IdentityProvider>;

  constructor(
    providers: readonly IdentityProvider[],
    private readonly users: UserRepository,
    /** Orçamento das chamadas ao provedor: a resposta inteira cabe em 3 s (ADR 0017). */
    private readonly budgetMs = 2_500
  ) {
    this.providers = new Map(providers.map(provider => [provider.id, provider]));
  }

  enabled(): ProviderId[] {
    return [...this.providers.keys()];
  }

  isEnabled(provider: ProviderId): boolean {
    return this.providers.has(provider);
  }

  begin(providerId: ProviderId): { url: string; transaction: OAuthTransaction } {
    const provider = this.providers.get(providerId);
    if (!provider) {
      throw new DomainError('not_found', 'Este provedor de login não está disponível.');
    }
    const transaction: OAuthTransaction = { provider: providerId, state: random(), nonce: random(), codeVerifier: random() };
    const codeChallenge = createHash('sha256').update(transaction.codeVerifier).digest('base64url');
    return { url: provider.authorizationUrl({ state: transaction.state, nonce: transaction.nonce, codeChallenge }), transaction };
  }

  async complete(providerId: ProviderId, params: CallbackParams, transaction: OAuthTransaction | null): Promise<User> {
    const provider = this.providers.get(providerId);
    if (params.error) {
      throw new ExternalLoginError('cancelado');
    }
    if (!provider || !transaction || transaction.provider !== providerId || !params.state || !params.code
      || !sameText(params.state, transaction.state)) {
      throw new ExternalLoginError('expirado');
    }

    let identity: ExternalIdentity;
    try {
      identity = await provider.identify(params.code, transaction.codeVerifier, transaction.nonce, AbortSignal.timeout(this.budgetMs));
    } catch (error) {
      throw new ExternalLoginError('provedor-indisponivel', error);
    }
    return this.resolveUser(identity);
  }

  private async resolveUser(identity: ExternalIdentity): Promise<User> {
    const linked = await this.users.findByIdentity(identity.provider, identity.subject);
    if (linked) {
      return this.ensureActive(linked);
    }
    // Sem e-mail verificado não há como garantir que a conta é de quem diz ser (account takeover).
    if (!identity.email || !identity.emailVerified) {
      throw new ExternalLoginError('email-nao-verificado');
    }

    const existing = await this.users.findCredentials(identity.email.toLowerCase());
    if (existing) {
      // Contas da equipe entram só com senha: o provedor externo não amplia quem pode editar o catálogo.
      if (existing.role !== 'student' || existing.demo) {
        throw new ExternalLoginError('conta-da-equipe');
      }
      this.ensureActive(existing);
      await this.users.linkIdentity(existing.id, identity.provider, identity.subject);
      return existing;
    }
    return this.createStudent(identity, identity.email);
  }

  private async createStudent(identity: ExternalIdentity, email: string): Promise<User> {
    const name = identity.name?.trim().slice(0, 100) || email.split('@')[0]!;
    const base = suggestUsername(identity.name || email.split('@')[0]!);
    for (let attempt = 0; attempt < USERNAME_ATTEMPTS; attempt++) {
      const username = attempt === 0 ? base : `${base.slice(0, 33)}-${randomBytes(3).toString('hex')}`;
      try {
        return await this.users.createWithIdentity(
          { username, name: name.length >= 2 ? name : username, email, role: 'student', passwordHash: null },
          identity.provider,
          identity.subject
        );
      } catch (error) {
        // Só o nome de usuário repetido justifica nova tentativa; e-mail repetido aqui é corrida rara.
        if (!(error instanceof DomainError && error.kind === 'conflict' && /nome de usuário/.test(error.message))) {
          throw error;
        }
      }
    }
    throw new Error('Não foi possível gerar um nome de usuário livre.');
  }

  private ensureActive(user: User): User {
    if (!user.active) {
      throw new ExternalLoginError('conta-desativada');
    }
    return user;
  }
}
