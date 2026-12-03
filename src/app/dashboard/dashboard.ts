import { Course, Enrollment } from '../courses/course';

// Contratos de GET /api/dashboard/admin e GET /api/enrollments/summary.

export type Period = 7 | 30 | 90;
export type Series = 'signups' | 'enrollments' | 'completions';

export interface DailyPoint {
  date: string;
  signups: number;
  enrollments: number;
  completions: number;
}

export interface AdminDashboard {
  period: { days: Period; from: string; to: string };
  totals: { students: number; staff: number; courses: number; enrollments: number; completions: number; completionRate: number };
  inPeriod: { newStudents: number; newEnrollments: number; newCompletions: number };
  daily: DailyPoint[];
  byCategory: { slug: string; name: string; courses: number; enrollments: number }[];
  topCourses: { id: number; name: string; students: number; completed: number; completionRate: number }[];
  recentActivity: { at: string; actor: string | null; action: 'create' | 'update' | 'delete'; entity: string; entityId: number; label: string | null }[];
}

export interface LearningSummary {
  inProgress: number;
  completed: number;
  averageProgress: number;
  continueWith: Enrollment | null;
  recommendations: Course[];
}

export const PERIODS: Period[] = [7, 30, 90];

export function seriesLabel(series: Series): string {
  switch (series) {
    case 'signups': return 'Novos alunos';
    case 'enrollments': return 'Matrículas';
    default: return 'Conclusões';
  }
}

/** Singular e plural para a leitura do gráfico. */
export function seriesUnit(series: Series): [string, string] {
  switch (series) {
    case 'signups': return ['novo aluno', 'novos alunos'];
    case 'enrollments': return ['matrícula', 'matrículas'];
    default: return ['conclusão', 'conclusões'];
  }
}

/** Frase da atividade recente: "admin criou o curso Excel essencial". */
export function activityText(entry: AdminDashboard['recentActivity'][number]): string {
  const who = entry.actor ?? 'O sistema';
  const verb = { create: 'criou', update: 'alterou', delete: 'excluiu' }[entry.action];
  const what = entry.entity === 'course' ? 'o curso' : entry.entity === 'user' ? 'o usuário' : entry.entity;
  return `${who} ${verb} ${what} ${entry.label ?? `#${entry.entityId}`}`;
}
