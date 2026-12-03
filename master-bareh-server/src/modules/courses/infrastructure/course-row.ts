import type { Kysely } from 'kysely';

import type { Database } from '../../../shared/db/schema.js';
import type { Course } from '../domain/course.js';

/**
 * Consulta base de cursos: categoria por LEFT JOIN e alunos por subconsulta na chave
 * enrollments_course_id_idx. Usada pela vitrine, pelo detalhe e pelas matrículas.
 */
export function selectCourses(db: Kysely<Database>) {
  return db.selectFrom('courses')
    .leftJoin('categories', 'categories.id', 'courses.category_id')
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
  rating: number;
  duration: number | null;
  code: string | null;
  releaseDate: string | null;
  imageUrl: string;
  level: Course['level'];
  instructor: string | null;
  categoryId: number | null;
  categorySlug: string | null;
  categoryName: string | null;
  students: number | string | null;
}

export function toCourse(row: CourseRow): Course {
  const { categoryId, categorySlug, categoryName, students, ...course } = row;
  return {
    ...course,
    category: categoryId !== null && categorySlug !== null && categoryName !== null
      ? { id: categoryId, slug: categorySlug, name: categoryName }
      : null,
    students: Number(students ?? 0)
  };
}
