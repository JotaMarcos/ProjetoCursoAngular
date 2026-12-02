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

/** Regras da listagem: página padrão de 12 cursos, no máximo 50 por página. */
export const COURSE_PAGE = { defaultSize: 12, maxSize: 50 } as const;
const MAX_TERMS = 8;
const MAX_TERM_LENGTH = 40;

export interface CourseQuery {
  /** Texto livre digitado pelo usuário. */
  text: string;
  page: number;
  pageSize: number;
}

export interface CoursePage {
  items: Course[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Quebra o texto em termos de busca: só letras e números, em minúsculas, sem repetição.
 * Pontuação e operadores ficam de fora, então nenhum termo altera a sintaxe da consulta.
 */
export function searchTerms(text: string): string[] {
  const words = text.toLocaleLowerCase('pt-BR').match(/[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(words.map(word => word.slice(0, MAX_TERM_LENGTH)))].slice(0, MAX_TERMS);
}

export const courseNotFound = (id: number) => new DomainError('not_found', `Curso ${id} não encontrado.`);
export const duplicateCourseCode = (code: string) => new DomainError('conflict', `Já existe um curso com o código "${code}".`);
