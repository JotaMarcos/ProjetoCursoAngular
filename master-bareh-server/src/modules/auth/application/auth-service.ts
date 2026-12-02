import { createHash, randomBytes } from 'node:crypto';

import { invalidCredentials, type User } from '../domain/user.js';
import type { PasswordHasher, SessionStore, UserRepository } from './ports.js';

export interface AuthPolicy {
  sessionTtlHours: number;
  maxFailedAttempts: number;
  lockMinutes: number;
}

export interface ActiveSession {
  user: User;
  expiresAt: Date;
  /** true quando o prazo foi renovado e o cookie precisa ser reenviado. */
  renewed: boolean;
}

// 32 bytes aleatórios (256 bits) em base64url: 43 caracteres (OWASP Session Management Cheat Sheet).
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
// Renovar a cada requisição geraria uma escrita por chamada; 5 minutos de folga bastam.
const RENEW_AFTER_MS = 5 * 60_000;

/** O banco guarda só o SHA-256: quem lê a tabela sessions não consegue usar as sessões. */
export const hashToken = (token: string): Buffer => createHash('sha256').update(token).digest();

export class AuthService {
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionStore,
    private readonly hasher: PasswordHasher,
    private readonly policy: AuthPolicy,
    private readonly now: () => Date = () => new Date()
  ) {}

  async login(email: string, password: string): Promise<{ token: string; user: User; expiresAt: Date }> {
    const credentials = await this.users.findCredentials(email);
    // Sempre calcula um hash, mesmo sem usuário: o tempo de resposta não revela se o e-mail existe.
    const passwordMatches = await this.hasher.verify(password, credentials?.passwordHash ?? await this.getDummyHash());
    if (!credentials) {
      throw invalidCredentials();
    }

    const now = this.now();
    const locked = credentials.lockedUntil !== null && credentials.lockedUntil > now;
    if (!credentials.active || locked) {
      throw invalidCredentials();
    }
    if (!passwordMatches) {
      await this.users.registerFailedLogin(credentials.id, this.policy.maxFailedAttempts, this.policy.lockMinutes);
      throw invalidCredentials();
    }

    await this.users.clearFailedLogins(credentials.id);
    await this.sessions.deleteExpired(now);

    const token = randomBytes(32).toString('base64url');
    const expiresAt = this.expiresFrom(now);
    await this.sessions.create(hashToken(token), credentials.id, expiresAt);
    // Lista explícita: um campo novo nas credenciais nunca vaza para a resposta por acidente.
    const user: User = { id: credentials.id, email: credentials.email, role: credentials.role, active: credentials.active };
    return { token, user, expiresAt };
  }

  /** Valida o token do cookie; renova o prazo se a sessão estiver ativa. */
  async authenticate(token: string | undefined): Promise<ActiveSession | null> {
    if (!token || !TOKEN_PATTERN.test(token)) {
      return null;
    }
    const tokenHash = hashToken(token);
    const now = this.now();
    const session = await this.sessions.find(tokenHash, now);
    if (!session) {
      return null;
    }

    const expiresAt = this.expiresFrom(now);
    if (expiresAt.getTime() - session.expiresAt.getTime() < RENEW_AFTER_MS) {
      return { user: session.user, expiresAt: session.expiresAt, renewed: false };
    }
    await this.sessions.extend(tokenHash, expiresAt);
    return { user: session.user, expiresAt, renewed: true };
  }

  async logout(token: string | undefined): Promise<void> {
    if (token && TOKEN_PATTERN.test(token)) {
      await this.sessions.delete(hashToken(token));
    }
  }

  private expiresFrom(now: Date): Date {
    return new Date(now.getTime() + this.policy.sessionTtlHours * 3_600_000);
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hasher.hash(randomBytes(16).toString('hex'));
    return this.dummyHash;
  }
}
