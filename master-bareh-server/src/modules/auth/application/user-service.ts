import type { Actor } from '../../../shared/actor.js';
import { cannotChangeOwnAccess, userNotFound, type Role, type User } from '../domain/user.js';
import type { PasswordHasher, SessionStore, UserRepository } from './ports.js';

export interface NewUserInput {
  email: string;
  password: string;
  role: Role;
}

export interface UserUpdateInput {
  role?: Role | undefined;
  active?: boolean | undefined;
  password?: string | undefined;
}

export class UserService {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionStore,
    private readonly hasher: PasswordHasher
  ) {}

  list(): Promise<User[]> {
    return this.users.list();
  }

  async create(input: NewUserInput, actor: Actor): Promise<User> {
    return this.users.create({ email: input.email, role: input.role, passwordHash: await this.hasher.hash(input.password) }, actor);
  }

  async update(id: number, input: UserUpdateInput, actor: Actor): Promise<User> {
    // Impede que o sistema fique sem administrador por engano.
    if (id === actor.userId && (input.active === false || input.role === 'editor')) {
      throw cannotChangeOwnAccess();
    }
    const passwordHash = input.password === undefined ? undefined : await this.hasher.hash(input.password);
    const user = await this.users.update(id, { role: input.role, active: input.active, passwordHash }, actor);
    if (!user) {
      throw userNotFound(id);
    }
    // Desativação e troca de senha encerram as sessões abertas na hora.
    if (input.active === false || passwordHash !== undefined) {
      await this.sessions.deleteForUser(id);
    }
    return user;
  }

  /** Usado pelo setup na implantação: cria o primeiro admin só se o e-mail ainda não existir. */
  async ensureAdmin(email: string, password: string): Promise<boolean> {
    if (await this.users.findCredentials(email)) {
      return false;
    }
    await this.users.create({ email, role: 'admin', passwordHash: await this.hasher.hash(password) }, null);
    return true;
  }
}
