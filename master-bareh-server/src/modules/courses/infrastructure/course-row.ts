import { sql, type Kysely } from 'kysely';

import type { Database } from '../../../shared/db/schema.js';
import type { Course } from '../domain/course.js';
import { MAX_DATA_AGE_DAYS } from '../domain/youtube.js';

/**
 * Curso que aparece no catálogo (ADR 0026): não foi retirado pela sincronização e, se veio do
 * YouTube, foi atualizado há menos de 30 dias (política do YouTube, III.E.4).
 */
export const visibleCourse = sql<boolean>`(courses.available AND (courses.youtube_playlist_id IS NULL OR courses.synced_at > now() - make_interval(days => ${MAX_DATA_AGE_DAYS})))`;

/**
 * Consulta base de cursos: categoria e canal por LEFT JOIN e alunos por subconsulta na chave
 * enrollments_course_id_idx. Usada pela vitrine, pelo detalhe e pelas matrículas.
 */
export function selectCourses(db: Kysely<Database>) {
  return db.selectFrom('courses')
    .leftJoin('categories', 'categories.id', 'courses.category_id')
    .leftJoin('youtube_channels', 'youtube_channels.id', 'courses.youtube_channel_id')
    .select(eb => [
      'courses.id',
      'courses.name',
      'courses.headline',
      'courses.description',
      'courses.price',
      'courses.rating',
      'courses.duration_minutes as duration',
      'courses.code',
      'courses.release_date as releaseDate',
      'courses.image_url as imageUrl',
      'courses.level',
      'courses.instructor',
      'categories.id as categoryId',
      'categories.slug as categorySlug',
      'categories.name as categoryName',
      'courses.youtube_playlist_id as playlistId',
      'youtube_channels.title as channelTitle',
      'youtube_channels.url as channelUrl',
      visibleCourse.as('visible'),
      eb.selectFrom('enrollments')
        .select(inner => inner.fn.countAll<number>().as('count'))
        .whereRef('enrollments.course_id', '=', 'courses.id')
        .as('students')
    ]);
}

export interface CourseRow {
  id: number;
  name: string;
  headline: string | null;
  description: string;
  price: number;
  rating: number | null;
  duration: number | null;
  code: string | null;
  releaseDate: string | null;
  imageUrl: string;
  level: Course['level'];
  instructor: string | null;
  categoryId: number | null;
  categorySlug: string | null;
  categoryName: string | null;
  playlistId: string | null;
  channelTitle: string | null;
  channelUrl: string | null;
  visible: boolean;
  students: number | string | null;
}

export function toCourse(row: CourseRow): Course {
  const { categoryId, categorySlug, categoryName, playlistId, channelTitle, channelUrl, visible, students, ...course } = row;
  return {
    ...course,
    category: categoryId !== null && categorySlug !== null && categoryName !== null
      ? { id: categoryId, slug: categorySlug, name: categoryName }
      : null,
    source: playlistId !== null && channelTitle !== null && channelUrl !== null
      ? { kind: 'youtube', channel: channelTitle, channelUrl, playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`, available: visible }
      : null,
    students: Number(students ?? 0)
  };
}
