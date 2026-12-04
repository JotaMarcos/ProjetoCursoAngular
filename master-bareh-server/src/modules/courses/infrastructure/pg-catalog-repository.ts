import { sql, type Kysely } from 'kysely';

import { recordAudit } from '../../../shared/db/audit.js';
import type { Database } from '../../../shared/db/schema.js';
import type { CatalogRepository } from '../application/ports.js';
import { DEFAULT_COURSE_IMAGE } from '../domain/course.js';
import type { Channel, ImportedCourse } from '../domain/youtube.js';

/**
 * Catálogo importado do YouTube (ADR 0026). A sincronização é do sistema (actor null na auditoria);
 * o histórico registra só as mudanças que importam: curso novo, retirado ou de volta.
 */
export class PgCatalogRepository implements CatalogRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async saveChannel(channel: Channel): Promise<number> {
    const { id } = await this.db.insertInto('youtube_channels')
      .values({ channel_id: channel.channelId, title: channel.title, url: channel.url })
      .onConflict(conflict => conflict.column('channel_id').doUpdateSet({ title: channel.title, url: channel.url }))
      .returning('id')
      .executeTakeFirstOrThrow();
    return id;
  }

  saveCourse(channelId: number, course: ImportedCourse): Promise<'created' | 'updated'> {
    return this.db.transaction().execute(async trx => {
      const category = await trx.selectFrom('categories').select('id').where('slug', '=', course.category).executeTakeFirst();
      const values = {
        name: course.name,
        headline: course.headline,
        description: course.description,
        price: 0,
        rating: null,
        duration_minutes: course.duration,
        release_date: course.releaseDate,
        image_url: course.imageUrl ?? DEFAULT_COURSE_IMAGE,
        level: course.level,
        instructor: course.instructor,
        category_id: category?.id ?? null,
        youtube_channel_id: channelId,
        synced_at: sql<Date>`now()`,
        available: true
      };
      const existing = await trx.selectFrom('courses').select(['id', 'available'])
        .where('youtube_playlist_id', '=', course.playlistId).forUpdate().executeTakeFirst();

      let courseId: number;
      if (existing) {
        courseId = existing.id;
        await trx.updateTable('courses').set(values).where('id', '=', courseId).execute();
        if (!existing.available) {
          await recordAudit(trx, { actor: null, action: 'update', entity: 'course', entityId: courseId, changes: { available: { from: false, to: true } } });
        }
      } else {
        ({ id: courseId } = await trx.insertInto('courses')
          .values({ ...values, youtube_playlist_id: course.playlistId })
          .returning('id').executeTakeFirstOrThrow());
        await recordAudit(trx, { actor: null, action: 'create', entity: 'course', entityId: courseId, changes: { name: course.name, youtubePlaylistId: course.playlistId } });
      }

      await trx.deleteFrom('lessons').where('course_id', '=', courseId).execute();
      await trx.insertInto('lessons').values(course.lessons.map(lesson => ({
        course_id: courseId,
        position: lesson.position,
        youtube_video_id: lesson.videoId,
        title: lesson.title,
        duration_seconds: lesson.duration
      }))).execute();
      return existing ? 'updated' : 'created';
    });
  }

  retireMissing(channelId: number, keptPlaylistIds: string[]): Promise<number> {
    return this.db.transaction().execute(async trx => {
      let query = trx.updateTable('courses').set({ available: false })
        .where('youtube_channel_id', '=', channelId)
        .where('available', '=', true);
      if (keptPlaylistIds.length) {
        query = query.where('youtube_playlist_id', 'not in', keptPlaylistIds);
      }
      const retired = await query.returning('id').execute();
      for (const { id } of retired) {
        await recordAudit(trx, { actor: null, action: 'update', entity: 'course', entityId: id, changes: { available: { from: true, to: false } } });
      }
      return retired.length;
    });
  }

  async markChannelSynced(channelId: number): Promise<void> {
    await this.db.updateTable('youtube_channels').set({ synced_at: sql<Date>`now()` }).where('id', '=', channelId).execute();
  }

  async lastSync(): Promise<Date | null> {
    const row = await this.db.selectFrom('youtube_channels').select(eb => eb.fn.max('synced_at').as('last')).executeTakeFirst();
    return row?.last ? new Date(row.last) : null;
  }
}
