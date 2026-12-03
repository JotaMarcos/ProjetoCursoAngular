import type { AdminDashboard, CourseStat, Period, Totals } from '../domain/report.js';

/** Dados brutos; as taxas são calculadas pela regra do domínio no serviço. */
export type RawAdminDashboard = Omit<AdminDashboard, 'totals' | 'topCourses'> & {
  totals: Omit<Totals, 'completionRate'>;
  topCourses: Omit<CourseStat, 'completionRate'>[];
};

export interface ReportRepository {
  adminDashboard(days: Period): Promise<RawAdminDashboard>;
}
