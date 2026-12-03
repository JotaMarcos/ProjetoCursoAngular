import { sql, type Kysely } from 'kysely';

import type { Database } from '../../../shared/db/schema.js';
import type { RawAdminDashboard, ReportRepository } from '../application/ports.js';
import { REPORT_TIME_ZONE, type ActivityEntry, type Period } from '../domain/report.js';

const ACTIVITY_LIMIT = 8;
const TOP_COURSES = 5;

/**
 * Leitura agregada para o painel (ADR 0024). Consulta tabelas de outros módulos só por SQL de leitura:
 * nenhum código de outro módulo é importado (ADR 0012). Nenhum dado pessoal cifrado é lido.
 */
export class PgReportRepository implements ReportRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async adminDashboard(days: Period): Promise<RawAdminDashboard> {
    // Início do período: meia-noite (horário do painel) de (hoje - dias + 1).
    const bounds = await sql<{ from: string; to: string; fromTs: Date }>`
      WITH today AS (SELECT (now() AT TIME ZONE ${REPORT_TIME_ZONE})::date AS day)
      SELECT to_char(day - ${days - 1}::int, 'YYYY-MM-DD') AS "from",
             to_char(day, 'YYYY-MM-DD') AS "to",
             ((day - ${days - 1}::int)::timestamp AT TIME ZONE ${REPORT_TIME_ZONE}) AS "fromTs"
      FROM today
    `.execute(this.db);
    const { from, to, fromTs } = bounds.rows[0]!;
    const localDay = (column: string) => sql.raw(`(${column} AT TIME ZONE '${REPORT_TIME_ZONE}')::date`);

    const [totals, daily, byCategory, topCourses, activity] = await Promise.all([
      sql<RawAdminDashboard['totals'] & RawAdminDashboard['inPeriod']>`
        SELECT
          (SELECT count(*) FROM users WHERE role = 'student' AND NOT demo)::int AS students,
          (SELECT count(*) FROM users WHERE role <> 'student')::int AS staff,
          (SELECT count(*) FROM courses)::int AS courses,
          (SELECT count(*) FROM enrollments)::int AS enrollments,
          (SELECT count(*) FROM enrollments WHERE completed_at IS NOT NULL)::int AS completions,
          (SELECT count(*) FROM users WHERE role = 'student' AND NOT demo AND created_at >= ${fromTs})::int AS "newStudents",
          (SELECT count(*) FROM enrollments WHERE enrolled_at >= ${fromTs})::int AS "newEnrollments",
          (SELECT count(*) FROM enrollments WHERE completed_at >= ${fromTs})::int AS "newCompletions"
      `.execute(this.db),
      // Um dia por linha, inclusive os dias sem movimento (zeros), para a série não ter buracos.
      sql<{ date: string; signups: number; enrollments: number; completions: number }>`
        WITH days AS (
          SELECT generate_series(${from}::date, ${to}::date, interval '1 day')::date AS day
        ),
        signups AS (
          SELECT ${localDay('created_at')} AS day, count(*) AS n FROM users
          WHERE role = 'student' AND NOT demo AND created_at >= ${fromTs} GROUP BY 1
        ),
        enrolled AS (
          SELECT ${localDay('enrolled_at')} AS day, count(*) AS n FROM enrollments WHERE enrolled_at >= ${fromTs} GROUP BY 1
        ),
        completed AS (
          SELECT ${localDay('completed_at')} AS day, count(*) AS n FROM enrollments WHERE completed_at >= ${fromTs} GROUP BY 1
        )
        SELECT to_char(days.day, 'YYYY-MM-DD') AS date,
               coalesce(signups.n, 0)::int AS signups,
               coalesce(enrolled.n, 0)::int AS enrollments,
               coalesce(completed.n, 0)::int AS completions
        FROM days
        LEFT JOIN signups ON signups.day = days.day
        LEFT JOIN enrolled ON enrolled.day = days.day
        LEFT JOIN completed ON completed.day = days.day
        ORDER BY days.day
      `.execute(this.db),
      sql<{ slug: string; name: string; courses: number; enrollments: number }>`
        SELECT c.slug, c.name, count(DISTINCT co.id)::int AS courses, count(e.course_id)::int AS enrollments
        FROM categories c
        LEFT JOIN courses co ON co.category_id = c.id
        LEFT JOIN enrollments e ON e.course_id = co.id
        GROUP BY c.id, c.slug, c.name, c.position
        ORDER BY enrollments DESC, c.position
      `.execute(this.db),
      sql<{ id: number; name: string; students: number; completed: number }>`
        SELECT co.id, co.name, count(*)::int AS students, count(e.completed_at)::int AS completed
        FROM enrollments e
        JOIN courses co ON co.id = e.course_id
        GROUP BY co.id, co.name
        ORDER BY students DESC, co.name
        LIMIT ${TOP_COURSES}
      `.execute(this.db),
      sql<ActivityEntry>`
        SELECT a.at, actor.username::text AS actor, a.action::text AS action, a.entity, a.entity_id AS "entityId",
               CASE a.entity
                 -- Curso excluído: o nome vem do histórico (criação e exclusão guardam o texto; edição, { from, to }).
                 WHEN 'course' THEN coalesce(co.name, a.changes -> 'name' ->> 'to', CASE WHEN jsonb_typeof(a.changes -> 'name') = 'string' THEN a.changes ->> 'name' END)
                 WHEN 'user' THEN target.username::text
               END AS label
        FROM audit_log a
        LEFT JOIN users actor ON actor.id = a.actor_id
        LEFT JOIN courses co ON a.entity = 'course' AND co.id = a.entity_id
        LEFT JOIN users target ON a.entity = 'user' AND target.id = a.entity_id
        ORDER BY a.id DESC
        LIMIT ${ACTIVITY_LIMIT}
      `.execute(this.db)
    ]);

    const { newStudents, newEnrollments, newCompletions, ...totalsRow } = totals.rows[0]!;
    return {
      period: { days, from, to },
      totals: totalsRow,
      inPeriod: { newStudents, newEnrollments, newCompletions },
      daily: daily.rows,
      byCategory: byCategory.rows,
      topCourses: topCourses.rows,
      recentActivity: activity.rows
    };
  }
}
