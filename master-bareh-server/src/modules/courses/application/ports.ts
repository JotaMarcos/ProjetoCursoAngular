import type { Actor } from '../../../shared/actor.js';
import type { Category, Course, CourseInput, CoursePage, Level, NewCourse, Sort } from '../domain/course.js';
import type { Enrollment } from '../domain/enrollment.js';

// Portas: o caso de uso depende destas interfaces, nunca do PostgreSQL ou da Wikipedia.
// As alterações recebem o Actor: o adaptador grava a autoria e a auditoria na mesma transação.

export interface CourseSearch {
  /** Termos já tratados pelo domínio (searchTerms); vazio lista todos. */
  terms: string[];
  page: number;
  pageSize: number;
  category?: string | undefined;
  level?: Level | undefined;
  /** Já resolvida pelo domínio (effectiveSort). */
  sort: Sort;
}

export interface CourseRepository {
  search(search: CourseSearch): Promise<CoursePage>;
  findById(id: number): Promise<Course | null>;
  /** Lança DomainError "conflict" se o código já existir e "not_found" se a categoria não existir. */
  create(course: NewCourse, actor: Actor): Promise<Course>;
  /** Retorna null se o curso não existir. */
  update(id: number, changes: CourseInput, actor: Actor): Promise<Course | null>;
  /** Retorna o curso removido, ou null se não existia. */
  delete(id: number, actor: Actor): Promise<Course | null>;
  /** Categorias em ordem de exibição, com a quantidade de cursos de cada uma. */
  categories(): Promise<Category[]>;
}

export interface EnrollmentRepository {
  /** true se criou; false se já existia. Lança "not_found" se o curso não existir. */
  enroll(userId: number, courseId: number): Promise<boolean>;
  listForUser(userId: number): Promise<Enrollment[]>;
  find(userId: number, courseId: number): Promise<Enrollment | null>;
  /** Retorna null se não houver matrícula. */
  updateProgress(userId: number, courseId: number, progress: number): Promise<Enrollment | null>;
  /** false se não havia matrícula. */
  cancel(userId: number, courseId: number): Promise<boolean>;
  /**
   * Cursos em que a pessoa ainda não está matriculada: primeiro das categorias que ela já cursa,
   * depois os mais populares.
   */
  recommend(userId: number, limit: number): Promise<Course[]>;
}

export interface ImageFinder {
  /** Nunca falha: sem resultado, devolve a imagem padrão. */
  findFor(courseName: string): Promise<string>;
}
