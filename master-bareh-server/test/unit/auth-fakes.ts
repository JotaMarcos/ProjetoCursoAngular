import type {
  NewUser,
  PasswordHasher,
  SessionStore,
  UserChanges,
  UserCredentials,
  UserRepository
} from '../../src/modules/auth/application/ports.js';
import { duplicateEmail, duplicateUsername, isEmailLogin, type ProviderId, type User } from '../../src/modules/auth/domain/user.js';

// Dublês em memória das portas de autenticação: testam as regras sem banco nem scrypt.

interface StoredUser extends UserCredentials {
  failedAttempts: number;
}

const toUser = ({ id, username, name, email, role, active, demo }: StoredUser): User => ({ id, username, name, email, role, active, demo });

export class InMemoryUsers implements UserRepository {
  users: StoredUser[] = [];
  identities = new Map<string, number>();

  constructor(readonly now: () => Date) {}

  async findCredentials(login: string) {
    const key = login.toLowerCase();
    const user = this.users.find(item => (isEmailLogin(key) ? item.email : item.username) === key);
    return user ? { ...user } : null;
  }

  async findById(id: number) {
    const user = this.users.find(item => item.id === id);
    return user ? toUser(user) : null;
  }

  async list() { return this.users.map(toUser); }

  async create(user: NewUser) {
    if (this.users.some(item => item.username === user.username)) throw duplicateUsername();
    if (this.users.some(item => item.email === user.email.toLowerCase())) throw duplicateEmail();
    const stored: StoredUser = {
      id: this.users.length + 1, active: true, failedAttempts: 0, lockedUntil: null,
      ...user, email: user.email.toLowerCase(), demo: user.demo ?? false
    };
    this.users.push(stored);
    return toUser(stored);
  }

  async update(id: number, changes: UserChanges) {
    const user = this.users.find(item => item.id === id);
    if (!user) return null;
    if (changes.role !== undefined) user.role = changes.role;
    if (changes.active !== undefined) user.active = changes.active;
    if (changes.passwordHash !== undefined) user.passwordHash = changes.passwordHash;
    if (changes.username !== undefined) user.username = changes.username;
    return toUser(user);
  }

  async registerFailedLogin(id: number, maxAttempts: number, lockMinutes: number) {
    const user = this.users.find(item => item.id === id)!;
    user.failedAttempts += 1;
    if (user.failedAttempts >= maxAttempts) {
      user.failedAttempts = 0;
      user.lockedUntil = new Date(this.now().getTime() + lockMinutes * 60_000);
    }
  }

  async clearFailedLogins(id: number) {
    const user = this.users.find(item => item.id === id)!;
    user.failedAttempts = 0;
    user.lockedUntil = null;
  }

  async findByIdentity(provider: ProviderId, subject: string) {
    const id = this.identities.get(`${provider}:${subject}`);
    return id === undefined ? null : this.findById(id);
  }

  async linkIdentity(userId: number, provider: ProviderId, subject: string) {
    this.identities.set(`${provider}:${subject}`, userId);
  }

  async createWithIdentity(user: NewUser, provider: ProviderId, subject: string) {
    const created = await this.create(user);
    await this.linkIdentity(created.id, provider, subject);
    return created;
  }
}

export class InMemorySessions implements SessionStore {
  sessions = new Map<string, { userId: number; expiresAt: Date; createdAt: Date }>();

  constructor(private readonly users: InMemoryUsers) {}

  async create(tokenHash: Buffer, userId: number, expiresAt: Date) {
    this.sessions.set(tokenHash.toString('hex'), { userId, expiresAt, createdAt: this.users.now() });
  }

  async find(tokenHash: Buffer, now: Date) {
    const session = this.sessions.get(tokenHash.toString('hex'));
    const user = session && await this.users.findById(session.userId);
    if (!session || !user || !user.active || session.expiresAt <= now) return null;
    return { user, expiresAt: session.expiresAt, createdAt: session.createdAt };
  }

  async extend(tokenHash: Buffer, expiresAt: Date) {
    this.sessions.get(tokenHash.toString('hex'))!.expiresAt = expiresAt;
  }

  async delete(tokenHash: Buffer) { this.sessions.delete(tokenHash.toString('hex')); }

  async deleteForUser(userId: number) {
    for (const [key, session] of this.sessions) {
      if (session.userId === userId) this.sessions.delete(key);
    }
  }

  async deleteExpired(now: Date) {
    for (const [key, session] of this.sessions) {
      if (session.expiresAt <= now) this.sessions.delete(key);
    }
  }
}

/** "Hash" reversível e instantâneo: o algoritmo real tem teste próprio. */
export class PlainHasher implements PasswordHasher {
  verifications = 0;
  async hash(password: string) { return `plain:${password}`; }
  async verify(password: string, hash: string) {
    this.verifications += 1;
    return hash === `plain:${password}`;
  }
}
