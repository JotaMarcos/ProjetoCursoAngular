import type { Course, CourseInput, NewCourse } from '../domain/course.js';

// Portas: o caso de uso depende destas interfaces, nunca do PostgreSQL ou da Wikipedia.

export interface CourseRepository {
  list(): Promise<Course[]>;
  findById(id: number): Promise<Course | null>;
  /** Lança DomainError "conflict" se o código já existir. */
  create(course: NewCourse): Promise<Course>;
  /** Retorna null se o curso não existir. */
  update(id: number, changes: CourseInput): Promise<Course | null>;
  /** Retorna o curso removido, ou null se não existia. */
  delete(id: number): Promise<Course | null>;
}

export interface ImageFinder {
  /** Nunca falha: sem resultado, devolve a imagem padrão. */
  findFor(courseName: string): Promise<string>;
}
