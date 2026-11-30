import type { Kysely } from 'kysely';

import type { Database } from '../../../shared/db/schema.js';
import { duplicateCourseCode, type Course, type CourseInput, type NewCourse } from '../domain/course.js';
import type { CourseRepository } from '../application/ports.js';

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

  list(): Promise<Course[]> {
    return this.db.selectFrom('courses').select(COLUMNS).orderBy('id').execute();
  }

  async findById(id: number): Promise<Course | null> {
    return (await this.db.selectFrom('courses').select(COLUMNS).where('id', '=', id).executeTakeFirst()) ?? null;
  }

  create(course: NewCourse): Promise<Course> {
    return this.translateErrors(course, () =>
      this.db.insertInto('courses')
        .values({ ...toRow(course), image_url: course.imageUrl })
        .returning(COLUMNS)
        .executeTakeFirstOrThrow()
    );
  }

  async update(id: number, changes: CourseInput): Promise<Course | null> {
    const updated = await this.translateErrors(changes, () =>
      this.db.updateTable('courses').set(toRow(changes)).where('id', '=', id).returning(COLUMNS).executeTakeFirst()
    );
    return updated ?? null;
  }

  async delete(id: number): Promise<Course | null> {
    return (await this.db.deleteFrom('courses').where('id', '=', id).returning(COLUMNS).executeTakeFirst()) ?? null;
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
