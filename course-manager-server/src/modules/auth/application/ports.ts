import type { Actor } from '../../../shared/actor.js';
import type { Role, User } from '../domain/user.js';

// Portas: os casos de uso de autenticação não conhecem PostgreSQL nem o algoritmo de hash.

export interface UserCredentials extends User {
  passwordHash: string;
  lockedUntil: Date | null;
}

export interface NewUser {
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UserChanges {
  role?: Role | undefined;
  active?: boolean | undefined;
  passwordHash?: string | undefined;
}

export interface UserRepository {
  findCredentials(email: string): Promise<UserCredentials | null>;
  findById(id: number): Promise<User | null>;
  list(): Promise<User[]>;
  /** Lança DomainError "conflict" se o e-mail já existir. actor null: criação pelo setup. */
  create(user: NewUser, actor: Actor | null): Promise<User>;
  /** Retorna null se o usuário não existir. */
  update(id: number, changes: UserChanges, actor: Actor): Promise<User | null>;
  /** Soma uma falha; ao atingir o limite, bloqueia a conta e zera o contador. */
  registerFailedLogin(id: number, maxAttempts: number, lockMinutes: number): Promise<void>;
  clearFailedLogins(id: number): Promise<void>;
}

export interface SessionStore {
  create(tokenHash: Buffer, userId: number, expiresAt: Date): Promise<void>;
  /** Só devolve sessão não expirada de usuário ativo. */
  find(tokenHash: Buffer, now: Date): Promise<{ user: User; expiresAt: Date } | null>;
  extend(tokenHash: Buffer, expiresAt: Date): Promise<void>;
  delete(tokenHash: Buffer): Promise<void>;
  deleteForUser(userId: number): Promise<void>;
  deleteExpired(now: Date): Promise<void>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}
