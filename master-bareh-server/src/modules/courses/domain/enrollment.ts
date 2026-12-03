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
