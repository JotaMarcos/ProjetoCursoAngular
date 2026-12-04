import type { Kysely } from 'kysely';

import type { PersonalDataCipher } from '../../../shared/crypto/personal-data-cipher.js';
import type { Database } from '../../../shared/db/schema.js';
import type { SessionStore } from '../application/ports.js';
import type { User } from '../domain/user.js';
import { toUser, USER_COLUMNS } from './user-row.js';

export class PgSessionStore implements SessionStore {
  constructor(private readonly db: Kysely<Database>, private readonly cipher: PersonalDataCipher) {}

  async create(tokenHash: Buffer, userId: number, expiresAt: Date): Promise<void> {
    await this.db.insertInto('sessions').values({ token_hash: tokenHash, user_id: userId, expires_at: expiresAt }).execute();
  }

  async find(tokenHash: Buffer, now: Date): Promise<{ user: User; expiresAt: Date; createdAt: Date } | null> {
    const row = await this.db.selectFrom('sessions')
      .innerJoin('users', 'users.id', 'sessions.user_id')
      .select([...USER_COLUMNS, 'sessions.expires_at as expiresAt', 'sessions.created_at as createdAt'])
      .where('sessions.token_hash', '=', tokenHash)
      .where('sessions.expires_at', '>', now)
      .where('users.active', '=', true)
      .executeTakeFirst();
    if (!row) {
      return null;
    }
    return { user: toUser(row, this.cipher), expiresAt: row.expiresAt, createdAt: row.createdAt };
  }

  async extend(tokenHash: Buffer, expiresAt: Date): Promise<void> {
    await this.db.updateTable('sessions')
      .set({ expires_at: expiresAt, last_seen_at: new Date() })
      .where('token_hash', '=', tokenHash)
      .execute();
  }

  async delete(tokenHash: Buffer): Promise<void> {
    await this.db.deleteFrom('sessions').where('token_hash', '=', tokenHash).execute();
  }

  async deleteForUser(userId: number): Promise<void> {
    await this.db.deleteFrom('sessions').where('user_id', '=', userId).execute();
  }

  async deleteExpired(now: Date): Promise<void> {
    await this.db.deleteFrom('sessions').where('expires_at', '<=', now).execute();
  }
}
