import { sql, type Kysely } from 'kysely';

import type { Actor } from '../../../shared/actor.js';
import { normalizeEmail, type PersonalDataCipher } from '../../../shared/crypto/personal-data-cipher.js';
import { recordAudit } from '../../../shared/db/audit.js';
import type { Database } from '../../../shared/db/schema.js';
import type { NewUser, UserChanges, UserCredentials, UserRepository } from '../application/ports.js';
import { duplicateEmail, duplicateUsername, isEmailLogin, type ProviderId, type User } from '../domain/user.js';
import { toUser, USER_COLUMNS } from './user-row.js';

const UNIQUE_VIOLATION = '23505';

function translateUniqueViolation(error: unknown): never {
  const { code, constraint } = error as { code?: string; constraint?: string };
  if (code === UNIQUE_VIOLATION) {
    throw constraint === 'users_username_key' ? duplicateUsername() : duplicateEmail();
  }
  throw error;
}

/** E-mail e nome são cifrados aqui, na borda com o banco; o resto da aplicação só vê texto claro (ADR 0020). */
export class PgUserRepository implements UserRepository {
  constructor(private readonly db: Kysely<Database>, private readonly cipher: PersonalDataCipher) {}

  async findCredentials(login: string): Promise<UserCredentials | null> {
    const query = this.db.selectFrom('users').select([...USER_COLUMNS, 'password_hash', 'locked_until']);
    // E-mail pelo índice cego; nome de usuário é citext, sem diferenciar maiúsculas.
    const row = await (isEmailLogin(login)
      ? query.where('email_hash', '=', this.cipher.emailIndex(normalizeEmail(login)))
      : query.where('username', '=', login)
    ).executeTakeFirst();
    return row ? { ...toUser(row, this.cipher), passwordHash: row.password_hash, lockedUntil: row.locked_until } : null;
  }

  async findById(id: number): Promise<User | null> {
    const row = await this.db.selectFrom('users').select(USER_COLUMNS).where('id', '=', id).executeTakeFirst();
    return row ? toUser(row, this.cipher) : null;
  }

  async list(): Promise<User[]> {
    const rows = await this.db.selectFrom('users').select(USER_COLUMNS).orderBy('username').execute();
    return rows.map(row => toUser(row, this.cipher));
  }

  async create(user: NewUser, actor: Actor | null): Promise<User> {
    try {
      return await this.db.transaction().execute(trx => this.insertUser(trx, user, actor));
    } catch (error) {
      return translateUniqueViolation(error);
    }
  }

  async createWithIdentity(user: NewUser, provider: ProviderId, subject: string): Promise<User> {
    try {
      return await this.db.transaction().execute(async trx => {
        const created = await this.insertUser(trx, user, null, { provider });
        await trx.insertInto('user_identities').values({ provider, subject, user_id: created.id }).execute();
        return created;
      });
    } catch (error) {
      return translateUniqueViolation(error);
    }
  }

  async findByIdentity(provider: ProviderId, subject: string): Promise<User | null> {
    const row = await this.db.selectFrom('user_identities')
      .innerJoin('users', 'users.id', 'user_identities.user_id')
      .select(USER_COLUMNS)
      .where('user_identities.provider', '=', provider)
      .where('user_identities.subject', '=', subject)
      .executeTakeFirst();
    return row ? toUser(row, this.cipher) : null;
  }

  async linkIdentity(userId: number, provider: ProviderId, subject: string): Promise<void> {
    await this.db.transaction().execute(async trx => {
      // Dois retornos simultâneos do provedor: a segunda ligação é a mesma, nada a fazer.
      const linked = await trx.insertInto('user_identities')
        .values({ provider, subject, user_id: userId })
        .onConflict(conflict => conflict.columns(['provider', 'subject']).doNothing())
        .executeTakeFirst();
      if (Number(linked.numInsertedOrUpdatedRows ?? 0) === 0) {
        return;
      }
      // O cadastro próprio não confirma o e-mail: a senha pode ter sido criada por outra pessoa com o
      // e-mail da vítima (sequestro prévio de conta, CWE-287). O provedor acabou de provar quem é o dono,
      // então a senha anterior deixa de valer e as sessões abertas com ela terminam (ADR 0028).
      const revoked = await trx.updateTable('users').set({ password_hash: null })
        .where('id', '=', userId).where('password_hash', 'is not', null)
        .returning('id').executeTakeFirst();
      if (revoked) {
        await trx.deleteFrom('sessions').where('user_id', '=', userId).execute();
      }
      await recordAudit(trx, { actor: null, action: 'update', entity: 'user', entityId: userId, changes: { identityLinked: provider, passwordRevoked: Boolean(revoked) } });
    });
  }

  private async insertUser(trx: Kysely<Database>, user: NewUser, actor: Actor | null, extra: Record<string, unknown> = {}): Promise<User> {
    const email = normalizeEmail(user.email);
    const created = await trx.insertInto('users')
      .values({
        username: user.username,
        name_encrypted: this.cipher.encrypt(user.name, 'users.name'),
        email_encrypted: this.cipher.encrypt(email, 'users.email'),
        email_hash: this.cipher.emailIndex(email),
        password_hash: user.passwordHash,
        role: user.role,
        demo: user.demo ?? false
      })
      .returning(USER_COLUMNS)
      .executeTakeFirstOrThrow();
    // Auditoria sem dados pessoais: o histórico é imutável e não pode guardar e-mail nem nome.
    await recordAudit(trx, { actor, action: 'create', entity: 'user', entityId: created.id, changes: { username: created.username, role: created.role, ...extra } });
    return toUser(created, this.cipher);
  }

  async update(id: number, changes: UserChanges, actor: Actor | null): Promise<User | null> {
    try {
      return await this.db.transaction().execute(async trx => {
        const updated = await trx.updateTable('users')
          .set({
            role: changes.role,
            active: changes.active,
            password_hash: changes.passwordHash,
            username: changes.username,
            // Senha redefinida pelo admin também desbloqueia a conta.
            ...(changes.passwordHash ? { failed_attempts: 0, locked_until: null } : {})
          })
          .where('id', '=', id)
          .returning(USER_COLUMNS)
          .executeTakeFirst();
        if (!updated) {
          return null;
        }
        const audited = {
          ...(changes.role === undefined ? {} : { role: changes.role }),
          ...(changes.active === undefined ? {} : { active: changes.active }),
          ...(changes.username === undefined ? {} : { username: changes.username }),
          ...(changes.passwordHash === undefined ? {} : { passwordReset: true })
        };
        await recordAudit(trx, { actor, action: 'update', entity: 'user', entityId: id, changes: audited });
        return toUser(updated, this.cipher);
      });
    } catch (error) {
      return translateUniqueViolation(error);
    }
  }

  async registerFailedLogin(id: number, maxAttempts: number, lockMinutes: number): Promise<void> {
    // No SET do UPDATE, failed_attempts ainda é o valor antigo nas duas expressões.
    await this.db.updateTable('users')
      .set({
        failed_attempts: sql<number>`CASE WHEN failed_attempts + 1 >= ${maxAttempts} THEN 0 ELSE failed_attempts + 1 END`,
        locked_until: sql<Date | null>`CASE WHEN failed_attempts + 1 >= ${maxAttempts} THEN now() + make_interval(mins => ${lockMinutes}) ELSE locked_until END`
      })
      .where('id', '=', id)
      .execute();
  }

  async clearFailedLogins(id: number): Promise<void> {
    await this.db.updateTable('users')
      .set({ failed_attempts: 0, locked_until: null })
      .where('id', '=', id)
      .where(eb => eb.or([eb('failed_attempts', '>', 0), eb('locked_until', 'is not', null)]))
      .execute();
  }
}
