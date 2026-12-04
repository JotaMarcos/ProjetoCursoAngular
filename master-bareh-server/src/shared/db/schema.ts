import type { ColumnType, Generated } from 'kysely';

// Espelho tipado das tabelas criadas pelas migrations (src/shared/db/migrations).
// Preenchidas pelo banco (DEFAULT now() e trigger set_updated_at); a aplicação não grava.
type CreatedAt = ColumnType<Date, never, never>;
type UpdatedAt = ColumnType<Date, never, never>;

export interface UsersTable {
  id: Generated<number>;
  /** citext, único; público (aparece na interface). */
  username: string;
  /** AES-256-GCM (ADR 0020): v1.<chave>.<iv>.<tag>.<cifrado>. */
  name_encrypted: string;
  email_encrypted: string;
  /** HMAC-SHA-256 do e-mail normalizado: busca no login e unicidade sem texto claro. */
  email_hash: Buffer;
  /** null: conta só com provedor externo (ADR 0022). */
  password_hash: string | null;
  role: 'admin' | 'editor' | 'student';
  active: Generated<boolean>;
  demo: Generated<boolean>;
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

export interface UserIdentitiesTable {
  provider: 'google' | 'microsoft' | 'github';
  subject: string;
  user_id: number;
  created_at: CreatedAt;
}

export type CourseLevel = 'iniciante' | 'intermediario' | 'avancado' | 'todos';

export interface CategoriesTable {
  id: Generated<number>;
  slug: string;
  name: string;
  icon: string;
  position: Generated<number>;
}

export interface EnrollmentsTable {
  user_id: number;
  course_id: number;
  progress: Generated<number>;
  enrolled_at: CreatedAt;
  completed_at: Date | null;
  updated_at: UpdatedAt;
}

export interface CoursesTable {
  id: Generated<number>;
  name: string;
  description: string;
  price: number;
  /** null: curso importado, sem avaliação real (ADR 0026). */
  rating: number | null;
  duration_minutes: number | null;
  code: string | null;
  release_date: string | null;
  image_url: string;
  category_id: number | null;
  level: Generated<CourseLevel>;
  instructor: string | null;
  headline: string | null;
  youtube_playlist_id: string | null;
  youtube_channel_id: number | null;
  synced_at: Date | null;
  available: Generated<boolean>;
  created_by: number | null;
  updated_by: number | null;
  created_at: CreatedAt;
  updated_at: UpdatedAt;
}

export interface YoutubeChannelsTable {
  id: Generated<number>;
  channel_id: string;
  title: string;
  url: string;
  synced_at: Date | null;
}

export interface LessonsTable {
  course_id: number;
  position: number;
  youtube_video_id: string;
  title: string;
  duration_seconds: number | null;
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
  user_identities: UserIdentitiesTable;
  courses: CoursesTable;
  categories: CategoriesTable;
  enrollments: EnrollmentsTable;
  youtube_channels: YoutubeChannelsTable;
  lessons: LessonsTable;
  audit_log: AuditLogTable;
}
