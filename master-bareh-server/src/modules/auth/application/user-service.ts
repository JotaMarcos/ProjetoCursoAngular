import { randomBytes } from 'node:crypto';

import type { Actor } from '../../../shared/actor.js';
import {
  cannotChangeOwnAccess,
  demoAccountIsFixed,
  userNotFound,
  type Role,
  type User
} from '../domain/user.js';
import type { PasswordHasher, SessionStore, UserRepository } from './ports.js';

export interface NewUserInput {
  username: string;
  name: string;
  email: string;
  password: string;
  role: Role;
}

export type RegistrationInput = Omit<NewUserInput, 'role'>;

export interface UserUpdateInput {
  role?: Role | undefined;
  active?: boolean | undefined;
  password?: string | undefined;
}

export type EnsureResult = 'created' | 'unchanged' | 'username-updated';
export type DemoEnsureResult = 'created' | 'unchanged' | 'password-updated' | 'taken';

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
    const { password, ...data } = input;
    return this.users.create({ ...data, passwordHash: await this.hasher.hash(password) }, actor);
  }

  /** Cadastro próprio: sempre perfil de aluno, qualquer que seja o corpo da requisição (ADR 0019). */
  async register(input: RegistrationInput): Promise<User> {
    const { password, ...data } = input;
    return this.users.create({ ...data, role: 'student', passwordHash: await this.hasher.hash(password) }, null);
  }

  async update(id: number, input: UserUpdateInput, actor: Actor): Promise<User> {
    // Impede que o sistema fique sem administrador por engano.
    if (id === actor.userId && (input.active === false || (input.role !== undefined && input.role !== 'admin'))) {
      throw cannotChangeOwnAccess();
    }
    if (input.role !== undefined || input.password !== undefined) {
      const current = await this.users.findById(id);
      if (!current) {
        throw userNotFound(id);
      }
      if (current.demo && (input.password !== undefined || (input.role !== undefined && input.role !== 'student'))) {
        throw demoAccountIsFixed();
      }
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

  /**
   * Usado pelo setup na implantação: cria o primeiro admin só se o e-mail ainda não existir.
   * Se ele já existe com outro nome de usuário, só o nome muda; a senha nunca é trocada aqui.
   */
  async ensureAdmin(input: { email: string; username: string; name: string; password: string }): Promise<EnsureResult> {
    const existing = await this.users.findCredentials(input.email);
    if (!existing) {
      const { password, ...data } = input;
      await this.users.create({ ...data, role: 'admin', passwordHash: await this.hasher.hash(password) }, null);
      return 'created';
    }
    if (existing.username === input.username) {
      return 'unchanged';
    }
    await this.users.update(existing.id, { username: input.username }, null);
    return 'username-updated';
  }

  /**
   * Recuperação pelo operador (setup.js reset-admin), sem e-mail: troca a senha do admin inicial,
   * desbloqueia a conta e encerra as sessões. Retorna false se o e-mail não for de um admin.
   */
  async resetAdminPassword(email: string, password: string): Promise<boolean> {
    const admin = await this.users.findCredentials(email);
    if (!admin || admin.role !== 'admin') {
      return false;
    }
    await this.users.update(admin.id, { passwordHash: await this.hasher.hash(password), active: true }, null);
    await this.sessions.deleteForUser(admin.id);
    return true;
  }

  /**
   * Conta de demonstração do aluno (ADRs 0021 e 0025). Sem senha no ambiente, nasce com senha aleatória:
   * o botão "Experimentar como aluno" não usa senha. Com senha no ambiente, a conta passa a usá-la.
   * Nunca toma o nome de usuário de uma conta comum ("taken").
   */
  async ensureDemoStudent(input: { username: string; password?: string | undefined }): Promise<DemoEnsureResult> {
    const existing = await this.users.findCredentials(input.username);
    if (existing && !existing.demo) {
      return 'taken';
    }
    if (existing) {
      if (!input.password || (existing.passwordHash && await this.hasher.verify(input.password, existing.passwordHash))) {
        return 'unchanged';
      }
      await this.users.update(existing.id, { passwordHash: await this.hasher.hash(input.password) }, null);
      return 'password-updated';
    }
    const password = input.password ?? randomBytes(24).toString('base64url');
    await this.users.create({
      username: input.username,
      name: 'Aluno de demonstração',
      // Domínio reservado (RFC 2606): nunca recebe e-mail de verdade.
      email: `${input.username}@demo.invalid`,
      role: 'student',
      demo: true,
      passwordHash: await this.hasher.hash(password)
    }, null);
    return 'created';
  }
}
