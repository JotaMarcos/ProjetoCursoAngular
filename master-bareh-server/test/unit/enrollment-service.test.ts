import { beforeEach, describe, expect, test } from 'vitest';

import { EnrollmentService } from '../../src/modules/courses/application/enrollment-service.js';
import type { EnrollmentRepository } from '../../src/modules/courses/application/ports.js';
import { courseNotFound, type Course } from '../../src/modules/courses/domain/course.js';
import { isCompleted, summarize, type Enrollment } from '../../src/modules/courses/domain/enrollment.js';
import type { Actor } from '../../src/shared/actor.js';

const course = (id: number): Course => ({
  id, name: `Curso ${id}`, headline: null, description: 'd', price: 0, rating: 4, duration: 60, code: null,
  releaseDate: null, imageUrl: '/assets/images/default-course.svg', level: 'todos', instructor: null, category: null, source: null, students: 0
});

class InMemoryEnrollments implements EnrollmentRepository {
  items = new Map<string, Enrollment>();
  courses = new Set([1, 2]);
  private key = (userId: number, courseId: number) => `${userId}:${courseId}`;

  async enroll(userId: number, courseId: number) {
    if (!this.courses.has(courseId)) throw courseNotFound(courseId);
    if (this.items.has(this.key(userId, courseId))) return false;
    this.items.set(this.key(userId, courseId), { course: course(courseId), progress: 0, enrolledAt: new Date(), completedAt: null });
    return true;
  }
  async listForUser(userId: number) {
    return [...this.items.entries()].filter(([key]) => key.startsWith(`${userId}:`)).map(([, value]) => value);
  }
  async find(userId: number, courseId: number) { return this.items.get(this.key(userId, courseId)) ?? null; }
  async updateProgress(userId: number, courseId: number, progress: number) {
    const item = this.items.get(this.key(userId, courseId));
    if (!item) return null;
    item.progress = progress;
    item.completedAt = isCompleted(progress) ? item.completedAt ?? new Date() : null;
    return item;
  }
  async cancel(userId: number, courseId: number) { return this.items.delete(this.key(userId, courseId)); }
  async recommend() { return [course(3)]; }
}

describe('EnrollmentService', () => {
  const maria: Actor = { userId: 7, requestId: null };
  const joao: Actor = { userId: 8, requestId: null };
  let repository: InMemoryEnrollments;
  let service: EnrollmentService;

  beforeEach(() => {
    repository = new InMemoryEnrollments();
    service = new EnrollmentService(repository);
  });

  test('matricular é idempotente', async () => {
    expect((await service.enroll(1, maria)).created).toBe(true);
    const again = await service.enroll(1, maria);
    expect(again).toMatchObject({ created: false, enrollment: { progress: 0 } });
    expect(await service.mine(maria)).toHaveLength(1);
  });

  test('curso inexistente: not_found', async () => {
    await expect(service.enroll(99, maria)).rejects.toMatchObject({ kind: 'not_found' });
  });

  test('cada pessoa vê e altera só as próprias matrículas', async () => {
    await service.enroll(1, maria);
    expect(await service.mine(joao)).toEqual([]);
    await expect(service.updateProgress(1, 50, joao)).rejects.toMatchObject({ kind: 'not_found' });
    await expect(service.cancel(1, joao)).rejects.toMatchObject({ kind: 'not_found' });
  });

  test('progresso 100 conclui; voltar abaixo de 100 reabre', async () => {
    await service.enroll(2, maria);
    expect((await service.updateProgress(2, 100, maria)).completedAt).toBeInstanceOf(Date);
    expect((await service.updateProgress(2, 80, maria)).completedAt).toBeNull();
  });

  test('cancelar remove a matrícula', async () => {
    await service.enroll(1, maria);
    await service.cancel(1, maria);
    expect(await service.mine(maria)).toEqual([]);
  });
});

describe('summarize (painel do aluno)', () => {
  const item = (id: number, progress: number): Enrollment => ({ course: course(id), progress, enrolledAt: new Date(), completedAt: null });

  test('sem matrículas: zeros e só as recomendações', () => {
    expect(summarize([], [course(3)])).toEqual({ inProgress: 0, completed: 0, averageProgress: 0, continueWith: null, recommendations: [course(3)] });
  });

  test('conta andamento e concluídos, arredonda a média e continua pelo mais recente em andamento', () => {
    const summary = summarize([item(1, 100), item(2, 35), item(3, 0)], []);
    expect(summary).toMatchObject({ inProgress: 2, completed: 1, averageProgress: 45 });
    expect(summary.continueWith?.course.id).toBe(2);
  });

  test('pelo serviço, junta matrículas e recomendações da pessoa', async () => {
    const repository = new InMemoryEnrollments();
    const service = new EnrollmentService(repository);
    await service.enroll(1, { userId: 7, requestId: null });
    expect(await service.summary({ userId: 7, requestId: null })).toMatchObject({ inProgress: 1, recommendations: [{ id: 3 }] });
  });
});