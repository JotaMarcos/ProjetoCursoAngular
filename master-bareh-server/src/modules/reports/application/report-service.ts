import { completionRate, type AdminDashboard, type Period } from '../domain/report.js';
import type { ReportRepository } from './ports.js';

/** Painel do administrador (ADR 0024): só leitura, consultas agregadas no banco. */
export class ReportService {
  constructor(private readonly reports: ReportRepository) {}

  async adminDashboard(days: Period): Promise<AdminDashboard> {
    const data = await this.reports.adminDashboard(days);
    return {
      ...data,
      totals: { ...data.totals, completionRate: completionRate(data.totals.completions, data.totals.enrollments) },
      topCourses: data.topCourses.map(course => ({ ...course, completionRate: completionRate(course.completed, course.students) }))
    };
  }
}
