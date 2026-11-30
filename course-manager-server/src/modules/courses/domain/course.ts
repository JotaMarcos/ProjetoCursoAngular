import { DomainError } from '../../../shared/domain-error.js';

export const DEFAULT_COURSE_IMAGE = '/assets/images/default-course.svg';

export interface Course {
  id: number;
  name: string;
  description: string;
  price: number;
  rating: number;
  /** Duração em minutos. */
  duration: number | null;
  code: string | null;
  /** Data no formato YYYY-MM-DD, sem fuso. */
  releaseDate: string | null;
  imageUrl: string;
}

/**
 * Dados que o cliente informa. Campo opcional ausente (undefined) mantém o valor atual
 * na edição; null apaga o valor.
 */
export interface CourseInput {
  name: string;
  description: string;
  price: number;
  rating: number;
  duration?: number | null | undefined;
  code?: string | null | undefined;
  releaseDate?: string | null | undefined;
  imageUrl?: string | null | undefined;
}

export type NewCourse = CourseInput & { imageUrl: string };

export const courseNotFound = (id: number) => new DomainError('not_found', `Curso ${id} não encontrado.`);
export const duplicateCourseCode = (code: string) => new DomainError('conflict', `Já existe um curso com o código "${code}".`);
