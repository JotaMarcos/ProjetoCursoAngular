import type { PersonalDataCipher } from '../../../shared/crypto/personal-data-cipher.js';
import type { User } from '../domain/user.js';

/** Colunas lidas para montar um User; e-mail e nome chegam cifrados (ADR 0020). */
export const USER_COLUMNS = ['users.id', 'users.username', 'users.name_encrypted', 'users.email_encrypted', 'users.role', 'users.active', 'users.demo'] as const;

export interface UserRow {
  id: number;
  username: string;
  name_encrypted: string;
  email_encrypted: string;
  role: User['role'];
  active: boolean;
  demo: boolean;
}

export const toUser = (row: UserRow, cipher: PersonalDataCipher): User => ({
  id: row.id,
  username: row.username,
  name: cipher.decrypt(row.name_encrypted, 'users.name'),
  email: cipher.decrypt(row.email_encrypted, 'users.email'),
  role: row.role,
  active: row.active,
  demo: row.demo
});
