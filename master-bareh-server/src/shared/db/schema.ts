import type { ColumnType, Generated } from 'kysely';

// Espelho tipado das tabelas criadas pelas migrations (src/shared/db/migrations).
// Preenchidas pelo banco (DEFAULT now() e trigger set_updated_at); a aplicação não grava.
type CreatedAt = ColumnType<Date, never, never>;
type UpdatedAt = ColumnType<Date, never, never>;

export interface UsersTable {
  id: Generated<number>;
  email: string;
  password_hash: string;
  role: 'admin' | 'editor';
  active: Generated<boolean>;
  failed_attempts: Generated<number>;
  locked_until: Date | null;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export interface SessionsTable {
  token_hash: Buffer;
  user_id: number;
  created_at: CreatedAt;
  last_seen_at: Generated<Date>;
  expires_at: Date;
}

export interface CoursesTable {
  id: Generated<number>;
  name: string;
  description: string;
  price: number;
  rating: number;
  duration_minutes: number | null;
  code: string | null;
  release_date: string | null;
  image_url: string;
  created_by: number | null;
  updated_by: number | null;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export interface AuditLogTable {
  id: Generated<number>;
  actor_id: number | null;
  action: 'create' | 'update' | 'delete';
  entity: string;
  entity_id: number;
  changes: ColumnType<unknown, string, never>;
  request_id: string | null;
  at: CreatedAt;
}

export interface Database {
  users: UsersTable;
  sessions: SessionsTable;
  courses: CoursesTable;
  audit_log: AuditLogTable;
}
