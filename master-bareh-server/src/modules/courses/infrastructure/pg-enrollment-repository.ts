import { sql, type Kysely } from 'kysely';

import type { Database } from '../../../shared/db/schema.js';
import type { EnrollmentRepository } from '../application/ports.js';
import { courseNotFound, type Course } from '../domain/course.js';
import { isCompleted, type Enrollment } from '../domain/enrollment.js';
import { selectCourses, toCourse, visibleCourse } from './course-row.js';

const FOREIGN_KEY_VIOLATION = '23503';

export class PgEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async enroll(userId: number, courseId: number): Promise<boolean> {
    // Curso retirado do catálogo (ADR 0026) não recebe matrícula nova; quem já tinha continua tendo.
    const visible = await this.db.selectFrom('courses').select('id').where('id', '=', courseId).where(visibleCourse).executeTakeFirst();
    if (!visible) {
      if (await this.find(userId, courseId)) {
        return false;
      }
      throw courseNotFound(courseId);
    }
    try {
      const result = await this.db.insertInto('enrollments')
        .values({ user_id: userId, course_id: courseId })
        .onConflict(conflict => conflict.columns(['user_id', 'course_id']).doNothing())
        .executeTakeFirst();
      return Number(result.numInsertedOrUpdatedRows ?? 0) > 0;
    } catch (error) {
      if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) {
        throw courseNotFound(courseId);
      }
      throw error;
    }
  }

  async listForUser(userId: number): Promise<Enrollment[]> {
    return this.select(userId).orderBy('enrollments.updated_at', 'desc').orderBy('courses.name').execute()
      .then(rows => rows.map(toEnrollment));
  }

  async find(userId: number, courseId: number): Promise<Enrollment | null> {
    const row = await this.select(userId).where('enrollments.course_id', '=', courseId).executeTakeFirst();
    return row ? toEnrollment(row) : null;
  }

  async updateProgress(userId: number, courseId: number, progress: number): Promise<Enrollment | null> {
    const result = await this.db.updateTable('enrollments')
      .set({
        progress,
        // Mantém a primeira data de conclusão se o aluno só reabrir e concluir de novo no mesmo dia.
        completed_at: isCompleted(progress) ? sql<Date>`coalesce(completed_at, now())` : null
      })
      .where('user_id', '=', userId)
      .where('course_id', '=', courseId)
      .executeTakeFirst();
    return Number(result.numUpdatedRows) > 0 ? this.find(userId, courseId) : null;
  }

  async cancel(userId: number, courseId: number): Promise<boolean> {
    const result = await this.db.deleteFrom('enrollments')
      .where('user_id', '=', userId)
      .where('course_id', '=', courseId)
      .executeTakeFirst();
    return Number(result.numDeletedRows) > 0;
  }

  async recommend(userId: number, limit: number): Promise<Course[]> {
    const rows = await selectCourses(this.db)
      .where(visibleCourse)
      .where(eb => eb.not(eb.exists(
        eb.selectFrom('enrollments as mine').select('mine.course_id')
          .whereRef('mine.course_id', '=', 'courses.id').where('mine.user_id', '=', userId)
      )))
      // true quando o curso é de uma categoria que a pessoa já cursa: vem antes dos demais.
      // coalesce: sem categoria, o IN dá NULL, e NULL viria primeiro na ordem decrescente.
      .orderBy(sql`coalesce(courses.category_id IN (
        SELECT c.category_id FROM enrollments e JOIN courses c ON c.id = e.course_id
        WHERE e.user_id = ${userId} AND c.category_id IS NOT NULL
      ), false)`, 'desc')
      .orderBy('students', 'desc')
      .orderBy(sql`courses.rating DESC NULLS LAST`)
      .orderBy('courses.id')
      .limit(limit)
      .execute();
    return rows.map(toCourse);
  }

  private select(userId: number) {
    return selectCourses(this.db)
      .innerJoin('enrollments', 'enrollments.course_id', 'courses.id')
      .select(['enrollments.progress', 'enrollments.enrolled_at as enrolledAt', 'enrollments.completed_at as completedAt'])
      .where('enrollments.user_id', '=', userId);
  }
}

function toEnrollment(row: Parameters<typeof toCourse>[0] & { progress: number; enrolledAt: Date; completedAt: Date | null }): Enrollment {
  const { progress, enrolledAt, completedAt, ...course } = row;
  return { course: toCourse(course), progress, enrolledAt, completedAt };
}
