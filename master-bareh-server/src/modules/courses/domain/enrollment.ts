import { DomainError } from '../../../shared/domain-error.js';
import type { Course } from './course.js';

/** Matrícula gratuita do aluno num curso (ADR 0023). */
export interface Enrollment {
  course: Course;
  /** Percentual concluído, de 0 a 100. */
  progress: number;
  enrolledAt: Date;
  /** Preenchido quando o progresso chega a 100. */
  completedAt: Date | null;
}

export const PROGRESS_MIN = 0;
export const PROGRESS_MAX = 100;

/** Concluir é chegar a 100%; voltar abaixo disso reabre o curso. */
export const isCompleted = (progress: number): boolean => progress >= PROGRESS_MAX;

export const notEnrolled = (courseId: number) => new DomainError('not_found', `Você não está matriculado no curso ${courseId}.`);

/** Painel do aluno (ADR 0024). */
export interface LearningSummary {
  inProgress: number;
  completed: number;
  /** Média do progresso de todas as matrículas, de 0 a 100, inteira. */
  averageProgress: number;
  /** Curso em andamento mexido por último: "continue de onde parou". */
  continueWith: Enrollment | null;
  recommendations: Course[];
}

export const RECOMMENDATIONS = 4;

/** enrollments já vem do mais recente para o mais antigo (updated_at). */
export function summarize(enrollments: Enrollment[], recommendations: Course[]): LearningSummary {
  const completed = enrollments.filter(item => isCompleted(item.progress)).length;
  const total = enrollments.reduce((sum, item) => sum + item.progress, 0);
  return {
    inProgress: enrollments.length - completed,
    completed,
    averageProgress: enrollments.length ? Math.round(total / enrollments.length) : 0,
    continueWith: enrollments.find(item => !isCompleted(item.progress)) ?? null,
    recommendations
  };
}
