import { sql, type Kysely } from 'kysely';

import type { Actor } from '../../../shared/actor.js';
import { recordAudit } from '../../../shared/db/audit.js';
import type { Database } from '../../../shared/db/schema.js';
import { duplicateCourseCode, type Course, type CourseInput, type CoursePage, type NewCourse } from '../domain/course.js';
import type { CourseRepository, CourseSearch } from '../application/ports.js';

const COLUMNS = [
  'id',
  'name',
  'description',
  'price',
  'rating',
  'duration_minutes as duration',
  'code',
  'release_date as releaseDate',
  'image_url as imageUrl'
] as const;

const UNIQUE_VIOLATION = '23505';

/** Só os campos que mudaram, no formato { campo: { from, to } }. */
function diff(before: Course, after: Course): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of Object.keys(after) as (keyof Course)[]) {
    if (before[key] !== after[key]) {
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
    image_url: input.imageUrl ?? undefined
  };
}

export class PgCourseRepository implements CourseRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async search({ terms, page, pageSize }: CourseSearch): Promise<CoursePage> {
    // Prefixo em cada termo (enquanto se digita) e todos obrigatórios. Os termos só têm letras e
    // números (searchTerms) e ainda seguem como parâmetro, nunca concatenados ao SQL.
    const query = terms.map(term => `${term}:*`).join(' & ');
    const tsquery = sql`(to_tsquery('mb_simples', ${query}) || to_tsquery('mb_portugues', ${query}))`;
    const filtered = terms.length
      ? this.db.selectFrom('courses').where(sql<boolean>`search_vector @@ ${tsquery}`)
      : this.db.selectFrom('courses');

    const rows = filtered.select(COLUMNS).limit(pageSize).offset((page - 1) * pageSize);
    const ordered = terms.length
      ? rows.orderBy(sql`ts_rank(search_vector, ${tsquery})`, 'desc').orderBy('name').orderBy('id')
      : rows.orderBy('name').orderBy('id');

    const [items, count] = await Promise.all([
      ordered.execute(),
      filtered.select(eb => eb.fn.countAll<number>().as('total')).executeTakeFirstOrThrow()
    ]);
    return { items, total: Number(count.total), page, pageSize };
  }

  async findById(id: number): Promise<Course | null> {
    return (await this.db.selectFrom('courses').select(COLUMNS).where('id', '=', id).executeTakeFirst()) ?? null;
  }

  create(course: NewCourse, actor: Actor): Promise<Course> {
    return this.translateErrors(course, () => this.db.transaction().execute(async trx => {
      const created = await trx.insertInto('courses')
        .values({ ...toRow(course), image_url: course.imageUrl, created_by: actor.userId, updated_by: actor.userId })
        .returning(COLUMNS)
        .executeTakeFirstOrThrow();
      await recordAudit(trx, { actor, action: 'create', entity: 'course', entityId: created.id, changes: created });
      return created;
    }));
  }

  async update(id: number, changes: CourseInput, actor: Actor): Promise<Course | null> {
    const updated = await this.translateErrors(changes, () => this.db.transaction().execute(async trx => {
      // FOR UPDATE: duas edições simultâneas não gravam um "antes" desatualizado na auditoria.
      const before = await trx.selectFrom('courses').select(COLUMNS).where('id', '=', id).forUpdate().executeTakeFirst();
      if (!before) {
        return undefined;
      }
      const after = await trx.updateTable('courses')
        .set({ ...toRow(changes), updated_by: actor.userId })
        .where('id', '=', id)
        .returning(COLUMNS)
        .executeTakeFirstOrThrow();
      await recordAudit(trx, { actor, action: 'update', entity: 'course', entityId: id, changes: diff(before, after) });
      return after;
    }));
    return updated ?? null;
  }

  async delete(id: number, actor: Actor): Promise<Course | null> {
    const removed = await this.db.transaction().execute(async trx => {
      const course = await trx.deleteFrom('courses').where('id', '=', id).returning(COLUMNS).executeTakeFirst();
      if (course) {
        // Guarda o registro inteiro: permite reconstruir o curso excluído.
        await recordAudit(trx, { actor, action: 'delete', entity: 'course', entityId: id, changes: course });
      }
      return course;
    });
    return removed ?? null;
  }

  private async translateErrors<T>(input: CourseInput, run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if ((error as { code?: string }).code === UNIQUE_VIOLATION && input.code) {
        throw duplicateCourseCode(input.code);
      }
      throw error;
    }
  }
}
