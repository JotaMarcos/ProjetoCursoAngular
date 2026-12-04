import type { Actor } from '../../../shared/actor.js';
import type { ProviderId, Role, User } from '../domain/user.js';

// Portas: os casos de uso de autenticação não conhecem PostgreSQL, criptografia nem o algoritmo de hash.

export interface UserCredentials extends User {
  /** null: conta criada por provedor externo, sem senha (ADR 0022). */
  passwordHash: string | null;
  lockedUntil: Date | null;
}

export interface NewUser {
  username: string;
  name: string;
  /** Já normalizado (minúsculas); o repositório cifra e indexa. */
  email: string;
  passwordHash: string | null;
  role: Role;
  demo?: boolean;
}

export interface UserChanges {
  role?: Role | undefined;
  active?: boolean | undefined;
  passwordHash?: string | undefined;
  username?: string | undefined;
}

export interface UserRepository {
  /** login: e-mail normalizado ou nome de usuário em minúsculas. */
  findCredentials(login: string): Promise<UserCredentials | null>;
  findById(id: number): Promise<User | null>;
  list(): Promise<User[]>;
  /** Lança DomainError "conflict" se o e-mail ou o nome de usuário já existir. actor null: setup ou cadastro próprio. */
  create(user: NewUser, actor: Actor | null): Promise<User>;
  /** Retorna null se o usuário não existir. */
  update(id: number, changes: UserChanges, actor: Actor | null): Promise<User | null>;
  /** Soma uma falha; ao atingir o limite, bloqueia a conta e zera o contador. */
  registerFailedLogin(id: number, maxAttempts: number, lockMinutes: number): Promise<void>;
  clearFailedLogins(id: number): Promise<void>;
  /** Usuário ligado à conta do provedor, ou null. */
  findByIdentity(provider: ProviderId, subject: string): Promise<User | null>;
  /** Liga uma conta de provedor a um usuário existente (auditado). */
  linkIdentity(userId: number, provider: ProviderId, subject: string): Promise<void>;
  /** Cria o usuário e a ligação na mesma transação. Mesmos conflitos de create. */
  createWithIdentity(user: NewUser, provider: ProviderId, subject: string): Promise<User>;
}

export interface SessionStore {
  create(tokenHash: Buffer, userId: number, expiresAt: Date): Promise<void>;
  /** Só devolve sessão não expirada de usuário ativo. */
  find(tokenHash: Buffer, now: Date): Promise<{ user: User; expiresAt: Date; createdAt: Date } | null>;
  extend(tokenHash: Buffer, expiresAt: Date): Promise<void>;
  delete(tokenHash: Buffer): Promise<void>;
  deleteForUser(userId: number): Promise<void>;
  deleteExpired(now: Date): Promise<void>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

/** Quem o provedor diz que a pessoa é. Nenhum token do provedor sai do adaptador. */
export interface ExternalIdentity {
  provider: ProviderId;
  /** Id estável da conta no provedor (sub do OpenID Connect; id numérico no GitHub). */
  subject: string;
  email: string | null;
  /** O provedor garante que a pessoa controla o e-mail. */
  emailVerified: boolean;
  name: string | null;
}

export interface AuthorizationRequest {
  state: string;
  nonce: string;
  /** S256 do code_verifier (PKCE, RFC 7636). */
  codeChallenge: string;
}

export interface IdentityProvider {
  readonly id: ProviderId;
  authorizationUrl(request: AuthorizationRequest): string;
  /** Troca o código pela identidade. signal limita o tempo total (ADR 0017). */
  identify(code: string, codeVerifier: string, nonce: string, signal: AbortSignal): Promise<ExternalIdentity>;
}