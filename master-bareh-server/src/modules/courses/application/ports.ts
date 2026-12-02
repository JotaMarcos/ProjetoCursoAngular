import type { Actor } from '../../../shared/actor.js';
import type { Course, CourseInput, CoursePage, NewCourse } from '../domain/course.js';

// Portas: o caso de uso depende destas interfaces, nunca do PostgreSQL ou da Wikipedia.
// As alterações recebem o Actor: o adaptador grava a autoria e a auditoria na mesma transação.

export interface CourseSearch {
  /** Termos já tratados pelo domínio (searchTerms); vazio lista todos. */
  terms: string[];
  page: number;
  pageSize: number;
}

export interface CourseRepository {
  /** Com termos, ordena por relevância; sem termos, pelo nome. */
  search(search: CourseSearch): Promise<CoursePage>;
  findById(id: number): Promise<Course | null>;
  /** Lança DomainError "conflict" se o código já existir. */
  create(course: NewCourse, actor: Actor): Promise<Course>;
  /** Retorna null se o curso não existir. */
  update(id: number, changes: CourseInput, actor: Actor): Promise<Course | null>;
  /** Retorna o curso removido, ou null se não existia. */
  delete(id: number, actor: Actor): Promise<Course | null>;
}

export interface ImageFinder {
  /** Nunca falha: sem resultado, devolve a imagem padrão. */
  findFor(courseName: string): Promise<string>;
}
