import { sql, type Kysely } from 'kysely';

import type { Actor } from '../../../shared/actor.js';
import { recordAudit } from '../../../shared/db/audit.js';
import type { Database } from '../../../shared/db/schema.js';
import type { CourseRepository, CourseSearch } from '../application/ports.js';
import {
  categoryNotFound,
  duplicateCourseCode,
  type Category,
  type Course,
  type CourseInput,
  type CourseLesson,
  type CoursePage,
  type NewCourse
} from '../domain/course.js';
import { selectCourses, toCourse, visibleCourse } from './course-row.js';

const ratingDesc = sql`courses.rating DESC NULLS LAST`;
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/** Só os campos que mudaram, no formato { campo: { from, to } }. Alunos não é campo editável. */
function diff(before: Course, after: Course): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of Object.keys(after) as (keyof Course)[]) {
    if (key !== 'students' && JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      changes[key] = { from: before[key], to: after[key] };
    }
  }
  return changes;
}

function toRow(input: CourseInput) {
  return {
    name: input.name,
    description: input.description,
    price: input.price,
    rating: input.rating,
    duration_minutes: input.duration,
    code: input.code,
    release_date: input.releaseDate,
    // undefined: o Kysely omite a coluna (mantém o valor atual no UPDATE).
    image_url: input.imageUrl ?? undefined,
    headline: input.headline,
    level: input.level,
    instructor: input.instructor,
    category_id: input.categoryId
  };
}

/** Sem o número de alunos: o histórico guarda só o que alguém editou. */
const audited = ({ students: _students, ...course }: Course) => course;

export class PgCourseRepository implements CourseRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async search({ terms, page, pageSize, category, level, sort }: CourseSearch): Promise<CoursePage> {
    // Prefixo em cada termo (enquanto se digita) e todos obrigatórios. Os termos só têm letras e
    // números (searchTerms) e ainda seguem como parâmetro, nunca concatenados ao SQL.
    const query = terms.map(term => `${term}:*`).join(' & ');
    const tsquery = sql`(to_tsquery('mb_simples', ${query}) || to_tsquery('mb_portugues', ${query}))`;

    let filtered = this.db.selectFrom('courses').leftJoin('categories', 'categories.id', 'courses.category_id').where(visibleCourse);
    if (terms.length) {
      filtered = filtered.where(sql<boolean>`courses.search_vector @@ ${tsquery}`);
    }
    if (category) {
      filtered = filtered.where('categories.slug', '=', category);
    }
    if (level) {
      filtered = filtered.where('courses.level', '=', level);
    }

    let rows = selectCourses(this.db).where(visibleCourse).limit(pageSize).offset((page - 1) * pageSize);
    if (terms.length) {
      rows = rows.where(sql<boolean>`courses.search_vector @@ ${tsquery}`);
    }
    if (category) {
      rows = rows.where('categories.slug', '=', category);
    }
    if (level) {
      rows = rows.where('courses.level', '=', level);
    }
    switch (sort) {
      case 'relevancia':
        rows = rows.orderBy(sql`ts_rank(courses.search_vector, ${tsquery})`, 'desc');
        break;
      // Curso sem avaliação (importado) vai depois dos avaliados: em DESC o NULL viria primeiro.
      case 'populares':
        rows = rows.orderBy('students', 'desc').orderBy(ratingDesc);
        break;
      case 'avaliacao':
        rows = rows.orderBy(ratingDesc).orderBy('students', 'desc');
        break;
      case 'recentes':
        rows = rows.orderBy(sql`courses.release_date DESC NULLS LAST`);
        break;
      case 'menor-preco':
        rows = rows.orderBy('courses.price', 'asc').orderBy(ratingDesc);
        break;
      case 'nome':
        break;
    }
    // Desempate estável: a mesma página nunca repete nem pula cursos.
    rows = rows.orderBy('courses.name').orderBy('courses.id');

    const [items, count] = await Promise.all([
      rows.execute(),
      filtered.select(eb => eb.fn.countAll<number>().as('total')).executeTakeFirstOrThrow()
    ]);
    return { items: items.map(toCourse), total: Number(count.total), page, pageSize };
  }

  async findById(id: number, db: Kysely<Database> = this.db): Promise<Course | null> {
    const row = await selectCourses(db).where('courses.id', '=', id).executeTakeFirst();
    return row ? toCourse(row) : null;
  }

  async categories(): Promise<Category[]> {
    const rows = await this.db.selectFrom('categories')
      .leftJoin('courses', join => join.onRef('courses.category_id', '=', 'categories.id').on(visibleCourse))
      .select(eb => ['categories.id', 'categories.slug', 'categories.name', 'categories.icon', eb.fn.count<number>('courses.id').as('courseCount')])
      .groupBy(['categories.id', 'categories.slug', 'categories.name', 'categories.icon', 'categories.position'])
      .orderBy('categories.position')
      .execute();
    return rows.map(row => ({ ...row, courseCount: Number(row.courseCount) }));
  }

  async lessons(courseId: number): Promise<CourseLesson[]> {
    const rows = await this.db.selectFrom('lessons')
      .select(['position', 'youtube_video_id as videoId', 'title', 'duration_seconds as duration'])
      .where('course_id', '=', courseId)
      .orderBy('position')
      .execute();
    return rows;
  }

  create(course: NewCourse, actor: Actor): Promise<Course> {
    return this.translateErrors(course, () => this.db.transaction().execute(async trx => {
      const { id } = await trx.insertInto('courses')
        .values({ ...toRow(course), image_url: course.imageUrl, created_by: actor.userId, updated_by: actor.userId })
        .returning('id')
        .executeTakeFirstOrThrow();
      const created = (await this.findById(id, trx))!;
      await recordAudit(trx, { actor, action: 'create', entity: 'course', entityId: id, changes: audited(created) });
      return created;
    }));
  }

  async update(id: number, changes: CourseInput, actor: Actor): Promise<Course | null> {
    const updated = await this.translateErrors(changes, () => this.db.transaction().execute(async trx => {
      // FOR UPDATE: duas edições simultâneas não gravam um "antes" desatualizado na auditoria.
      const locked = await trx.selectFrom('courses').select('id').where('id', '=', id).forUpdate().executeTakeFirst();
      if (!locked) {
        return undefined;
      }
      const before = (await this.findById(id, trx))!;
      await trx.updateTable('courses').set({ ...toRow(changes), updated_by: actor.userId }).where('id', '=', id).execute();
      const after = (await this.findById(id, trx))!;
      await recordAudit(trx, { actor, action: 'update', entity: 'course', entityId: id, changes: diff(before, after) });
      return after;
    }));
    return updated ?? null;
  }

  async delete(id: number, actor: Actor): Promise<Course | null> {
    const removed = await this.db.transaction().execute(async trx => {
      const course = await this.findById(id, trx);
      if (!course) {
        return undefined;
      }
      await trx.deleteFrom('courses').where('id', '=', id).execute();
      // Guarda o registro inteiro: permite reconstruir o curso excluído.
      await recordAudit(trx, { actor, action: 'delete', entity: 'course', entityId: id, changes: audited(course) });
      return course;
    });
    return removed ?? null;
  }

  private async translateErrors<T>(input: CourseInput, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === UNIQUE_VIOLATION && input.code) {
        throw duplicateCourseCode(input.code);
      }
      if (code === FOREIGN_KEY_VIOLATION && input.categoryId) {
        throw categoryNotFound();
      }
      throw error;
    }
  }
}
