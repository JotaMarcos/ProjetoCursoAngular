import type { Actor } from '../../../shared/actor.js';
import type { Role, User } from '../domain/user.js';

// Portas: os casos de uso de autenticação não conhecem PostgreSQL, criptografia nem o algoritmo de hash.

export interface UserCredentials extends User {
  passwordHash: string;
  lockedUntil: Date | null;
}

export interface NewUser {
  username: string;
  name: string;
  /** Já normalizado (minúsculas); o repositório cifra e indexa. */
  email: string;
  passwordHash: string;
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
