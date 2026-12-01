import { sql, type Kysely } from 'kysely';

import type { Actor } from '../../../shared/actor.js';
import { recordAudit } from '../../../shared/db/audit.js';
import type { Database } from '../../../shared/db/schema.js';
import type { NewUser, UserChanges, UserCredentials, UserRepository } from '../application/ports.js';
import { duplicateEmail, type User } from '../domain/user.js';

const USER_COLUMNS = ['id', 'email', 'role', 'active'] as const;
const UNIQUE_VIOLATION = '23505';

export class PgUserRepository implements UserRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findCredentials(email: string): Promise<UserCredentials | null> {
    // A coluna é citext: a comparação ignora maiúsculas e minúsculas.
    const row = await this.db.selectFrom('users')
      .select([...USER_COLUMNS, 'password_hash as passwordHash', 'locked_until as lockedUntil'])
      .where('email', '=', email)
      .executeTakeFirst();
    return row ?? null;
  }

  async findById(id: number): Promise<User | null> {
    return (await this.db.selectFrom('users').select(USER_COLUMNS).where('id', '=', id).executeTakeFirst()) ?? null;
  }

  list(): Promise<User[]> {
    return this.db.selectFrom('users').select(USER_COLUMNS).orderBy('email').execute();
  }

  async create(user: NewUser, actor: Actor | null): Promise<User> {
    try {
      return await this.db.transaction().execute(async trx => {
        const created = await trx.insertInto('users')
          .values({ email: user.email, password_hash: user.passwordHash, role: user.role })
          .returning(USER_COLUMNS)
          .executeTakeFirstOrThrow();
        await recordAudit(trx, { actor, action: 'create', entity: 'user', entityId: created.id, changes: { email: created.email, role: created.role } });
        return created;
      });
    } catch (error) {
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
        throw duplicateEmail();
      }
      throw error;
    }
  }

  async update(id: number, changes: UserChanges, actor: Actor): Promise<User | null> {
    return this.db.transaction().execute(async trx => {
      const updated = await trx.updateTable('users')
        .set({
          role: changes.role,
          active: changes.active,
          password_hash: changes.passwordHash,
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
        ...(changes.passwordHash === undefined ? {} : { passwordReset: true })
      };
      await recordAudit(trx, { actor, action: 'update', entity: 'user', entityId: id, changes: audited });
      return updated;
    });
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
