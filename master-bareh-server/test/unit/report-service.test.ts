import { describe, expect, test } from 'vitest';

import { ReportService } from '../../src/modules/reports/application/report-service.js';
import { completionRate } from '../../src/modules/reports/domain/report.js';

describe('completionRate', () => {
  test.each([
    [0, 0, 0],
    [1, 3, 33.3],
    [2, 3, 66.7],
    [5, 5, 100]
  ])('%i de %i = %d%%', (completed, total, expected) => {
    expect(completionRate(completed, total)).toBe(expected);
  });
});

describe('ReportService', () => {
  test('aplica a regra da taxa no total e em cada curso, sem alterar o resto', async () => {
    const raw = {
      period: { days: 7 as const, from: '2026-11-27', to: '2026-12-03' },
      totals: { students: 3, staff: 1, courses: 16, enrollments: 4, completions: 1 },
      inPeriod: { newStudents: 2, newEnrollments: 4, newCompletions: 1 },
      daily: [],
      byCategory: [],
      topCourses: [{ id: 1, name: 'A', students: 3, completed: 1 }],
      recentActivity: []
    };
    const dashboard = await new ReportService({ adminDashboard: async () => raw }).adminDashboard(7);
    expect(dashboard.totals.completionRate).toBe(25);
    expect(dashboard.topCourses[0]!.completionRate).toBe(33.3);
    expect(dashboard.inPeriod).toEqual(raw.inPeriod);
  });
});