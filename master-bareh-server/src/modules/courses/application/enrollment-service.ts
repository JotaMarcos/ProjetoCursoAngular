import type { Actor } from '../../../shared/actor.js';
import { notEnrolled, RECOMMENDATIONS, summarize, type Enrollment, type LearningSummary } from '../domain/enrollment.js';
import type { EnrollmentRepository } from './ports.js';

/**
 * Matrícula gratuita (ADR 0023). A identidade vem do Actor montado na composição raiz:
 * o módulo de cursos não conhece o de autenticação (ADR 0012). Cada pessoa só vê e altera
 * as próprias matrículas: o usuário nunca vem do corpo da requisição.
 */
export class EnrollmentService {
  constructor(private readonly enrollments: EnrollmentRepository) {}

  mine(actor: Actor): Promise<Enrollment[]> {
    return this.enrollments.listForUser(actor.userId);
  }

  async summary(actor: Actor): Promise<LearningSummary> {
    const [enrollments, recommendations] = await Promise.all([
      this.enrollments.listForUser(actor.userId),
      this.enrollments.recommend(actor.userId, RECOMMENDATIONS)
    ]);
    return summarize(enrollments, recommendations);
  }

  /** Idempotente: matricular de novo devolve a matrícula existente. */
  async enroll(courseId: number, actor: Actor): Promise<{ enrollment: Enrollment; created: boolean }> {
    const created = await this.enrollments.enroll(actor.userId, courseId);
    const enrollment = await this.enrollments.find(actor.userId, courseId);
    if (!enrollment) {
      throw notEnrolled(courseId);
    }
    return { enrollment, created };
  }

  async updateProgress(courseId: number, progress: number, actor: Actor): Promise<Enrollment> {
    const enrollment = await this.enrollments.updateProgress(actor.userId, courseId, progress);
    if (!enrollment) {
      throw notEnrolled(courseId);
    }
    return enrollment;
  }

  async cancel(courseId: number, actor: Actor): Promise<void> {
    if (!await this.enrollments.cancel(actor.userId, courseId)) {
      throw notEnrolled(courseId);
    }
  }
}
