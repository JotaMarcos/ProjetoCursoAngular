/** Períodos do painel, em dias (hoje incluído). */
export const PERIODS = [7, 30, 90] as const;
export type Period = typeof PERIODS[number];

/** Os dias do painel seguem o horário de Brasília: um cadastro às 23h de segunda conta na segunda. */
export const REPORT_TIME_ZONE = 'America/Sao_Paulo';

export interface DailyPoint {
  /** YYYY-MM-DD no fuso do painel. */
  date: string;
  signups: number;
  enrollments: number;
  completions: number;
}

export interface CategoryStat {
  slug: string;
  name: string;
  courses: number;
  enrollments: number;
}

export interface CourseStat {
  id: number;
  name: string;
  students: number;
  completed: number;
  /** Percentual de matrículas concluídas, com uma casa decimal. */
  completionRate: number;
}

export interface ActivityEntry {
  at: Date;
  /** Nome de usuário de quem fez; null para o setup ou o cadastro próprio. */
  actor: string | null;
  action: 'create' | 'update' | 'delete';
  entity: string;
  entityId: number;
  /** Nome do curso ou nome de usuário afetado, quando ainda existe. */
  label: string | null;
}

export interface Totals {
  /** Alunos sem contar a conta de demonstração. */
  students: number;
  staff: number;
  courses: number;
  enrollments: number;
  completions: number;
  completionRate: number;
}

export interface PeriodTotals {
  newStudents: number;
  newEnrollments: number;
  newCompletions: number;
}

export interface AdminDashboard {
  period: { days: Period; from: string; to: string };
  totals: Totals;
  inPeriod: PeriodTotals;
  daily: DailyPoint[];
  byCategory: CategoryStat[];
  topCourses: CourseStat[];
  recentActivity: ActivityEntry[];
}

/** Concluídas sobre matrículas, em percentual com uma casa; 0 quando não há matrícula. */
export function completionRate(completed: number, total: number): number {
  return total > 0 ? Math.round((completed / total) * 1000) / 10 : 0;
}
