import { sql, type Kysely } from 'kysely';

// ADR 0026: cursos a partir de playlists públicas do YouTube, com aulas e sincronização.

export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    CREATE TABLE youtube_channels (
      id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      channel_id varchar(40) NOT NULL UNIQUE CHECK (channel_id ~ '^UC[A-Za-z0-9_-]{22}$'),
      title      varchar(150) NOT NULL CHECK (btrim(title) <> ''),
      url        varchar(200) NOT NULL CHECK (url ~ '^https://www\\.youtube\\.com/'),
      synced_at  timestamptz
    )
  `.execute(db);

  // Curso importado: sem avaliação real, a nota fica vazia em vez de inventada.
  await sql`ALTER TABLE courses ALTER COLUMN rating DROP NOT NULL`.execute(db);
  await sql`
    ALTER TABLE courses
      ADD COLUMN youtube_playlist_id varchar(64) UNIQUE CHECK (youtube_playlist_id ~ '^[A-Za-z0-9_-]+$'),
      ADD COLUMN youtube_channel_id  bigint REFERENCES youtube_channels (id),
      ADD COLUMN synced_at           timestamptz,
      ADD COLUMN available           boolean NOT NULL DEFAULT true,
      ADD CONSTRAINT courses_youtube_complete CHECK (
        (youtube_playlist_id IS NULL) = (youtube_channel_id IS NULL)
        AND (youtube_playlist_id IS NULL) = (synced_at IS NULL)
      )
  `.execute(db);
  await sql`CREATE INDEX courses_youtube_channel_id_idx ON courses (youtube_channel_id)`.execute(db);

  await sql`
    CREATE TABLE lessons (
      course_id        bigint NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
      position         smallint NOT NULL CHECK (position >= 0),
      youtube_video_id varchar(20) NOT NULL CHECK (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
      title            varchar(200) NOT NULL CHECK (btrim(title) <> ''),
      duration_seconds integer CHECK (duration_seconds >= 0),
      PRIMARY KEY (course_id, position)
    )
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP TABLE IF EXISTS lessons`.execute(db);
  await sql`DELETE FROM courses WHERE youtube_playlist_id IS NOT NULL`.execute(db);
  await sql`UPDATE courses SET rating = 0 WHERE rating IS NULL`.execute(db);
  await sql`
    ALTER TABLE courses
      DROP CONSTRAINT IF EXISTS courses_youtube_complete,
      DROP COLUMN IF EXISTS youtube_playlist_id,
      DROP COLUMN IF EXISTS youtube_channel_id,
      DROP COLUMN IF EXISTS synced_at,
      DROP COLUMN IF EXISTS available
  `.execute(db);
  await sql`ALTER TABLE courses ALTER COLUMN rating SET NOT NULL`.execute(db);
  await sql`DROP TABLE IF EXISTS youtube_channels`.execute(db);
}
