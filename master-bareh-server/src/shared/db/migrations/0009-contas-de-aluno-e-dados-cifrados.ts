import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

import { normalizeEmail, type PersonalDataCipher } from '../../crypto/personal-data-cipher.js';

// ADRs 0019, 0020 e 0021: perfil de aluno, nome de usuário, e-mail e nome cifrados, conta de demonstração.
// Precisa da chave de dados pessoais para cifrar os e-mails existentes (e decifrá-los no down);
// por isso é criada por fábrica, e não como módulo estático como as anteriores.

const USERNAME_CHECK = String.raw`username::text ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'`;

/** Cópia congelada da regra de nome de usuário de hoje: a migration não pode mudar se o domínio mudar. */
function usernameFrom(email: string): string {
  const base = email.split('@')[0]!
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/, '');
  return base.length >= 3 ? base : `usuario-${base || 'novo'}`.replace(/-+$/, '');
}

export function contasDeAlunoEDadosCifrados(cipher: PersonalDataCipher): Migration {
  return {
    async up(db: Kysely<unknown>): Promise<void> {
      await sql`ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'student'`.execute(db);
      await sql`
        ALTER TABLE users
          ADD COLUMN username        citext,
          ADD COLUMN name_encrypted  text,
          ADD COLUMN email_encrypted text,
          ADD COLUMN email_hash      bytea,
          ADD COLUMN demo            boolean NOT NULL DEFAULT false
      `.execute(db);

      const { rows } = await sql<{ id: number; email: string }>`SELECT id, email::text AS email FROM users ORDER BY id`.execute(db);
      const taken = new Set<string>();
      for (const { id, email } of rows) {
        let username = usernameFrom(email);
        if (taken.has(username)) {
          username = `${username.slice(0, 30)}-${id}`;
        }
        taken.add(username);
        const normalized = normalizeEmail(email);
        await sql`
          UPDATE users SET
            username = ${username},
            name_encrypted = ${cipher.encrypt(username, 'users.name')},
            email_encrypted = ${cipher.encrypt(normalized, 'users.email')},
            email_hash = ${cipher.emailIndex(normalized)}
          WHERE id = ${id}
        `.execute(db);
      }

      await sql.raw(`
        ALTER TABLE users
          ALTER COLUMN username SET NOT NULL,
          ALTER COLUMN name_encrypted SET NOT NULL,
          ALTER COLUMN email_encrypted SET NOT NULL,
          ALTER COLUMN email_hash SET NOT NULL,
          ADD CONSTRAINT users_username_key UNIQUE (username),
          ADD CONSTRAINT users_username_check CHECK (${USERNAME_CHECK}),
          ADD CONSTRAINT users_email_hash_key UNIQUE (email_hash),
          ADD CONSTRAINT users_email_hash_check CHECK (octet_length(email_hash) = 32),
          ADD CONSTRAINT users_demo_is_student CHECK (NOT demo OR role::text = 'student'),
          DROP COLUMN email
      `).execute(db);

      // O histórico guardava o e-mail em claro na criação de usuários. Ele é imutável por trigger;
      // a remoção desse dado pessoal é a única alteração feita nele, pelo dono do schema (LGPD, art. 46).
      await sql`ALTER TABLE audit_log DISABLE TRIGGER audit_log_no_change`.execute(db);
      await sql`
        UPDATE audit_log SET changes = (changes - 'email') || '{"emailRemoved": true}'::jsonb
        WHERE entity = 'user' AND changes ? 'email'
      `.execute(db);
      await sql`ALTER TABLE audit_log ENABLE TRIGGER audit_log_no_change`.execute(db);
    },

    async down(db: Kysely<unknown>): Promise<void> {
      // Usuários não são excluídos (0007): sem o perfil de aluno, não há para onde levar essas contas.
      const { rows: [students] } = await sql<{ count: string }>`SELECT count(*) AS count FROM users WHERE role::text = 'student'`.execute(db);
      if (Number(students?.count) > 0) {
        throw new Error('Há contas de aluno: o rollback da 0009 não pode removê-las (users não aceita DELETE).');
      }

      await sql`ALTER TABLE users ADD COLUMN email citext`.execute(db);
      const { rows } = await sql<{ id: number; email_encrypted: string }>`SELECT id, email_encrypted FROM users`.execute(db);
      for (const { id, email_encrypted } of rows) {
        await sql`UPDATE users SET email = ${cipher.decrypt(email_encrypted, 'users.email')} WHERE id = ${id}`.execute(db);
      }
      await sql`
        ALTER TABLE users
          ALTER COLUMN email SET NOT NULL,
          ADD CONSTRAINT users_email_key UNIQUE (email),
          ADD CONSTRAINT users_email_check CHECK (length(email) BETWEEN 3 AND 254),
          DROP COLUMN username,
          DROP COLUMN name_encrypted,
          DROP COLUMN email_encrypted,
          DROP COLUMN email_hash,
          DROP COLUMN demo
      `.execute(db);

      // PostgreSQL não remove valor de enum: recria o tipo sem "student".
      await sql`ALTER TABLE users ALTER COLUMN role TYPE text`.execute(db);
      await sql`DROP TYPE user_role`.execute(db);
      await sql`CREATE TYPE user_role AS ENUM ('admin', 'editor')`.execute(db);
      await sql`ALTER TABLE users ALTER COLUMN role TYPE user_role USING role::user_role`.execute(db);
      // A remoção do e-mail no audit_log não é desfeita: o dado não volta ao histórico.
    }
  };
}
