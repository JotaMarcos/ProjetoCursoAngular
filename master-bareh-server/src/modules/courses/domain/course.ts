import { DomainError } from '../../../shared/domain-error.js';

export const DEFAULT_COURSE_IMAGE = '/assets/images/default-course.svg';

/** Nível de experiência esperado de quem faz o curso. */
export const LEVELS = ['iniciante', 'intermediario', 'avancado', 'todos'] as const;
export type Level = typeof LEVELS[number];

/** Ordens da vitrine. `relevancia` só vale com texto de busca. */
export const SORTS = ['relevancia', 'populares', 'avaliacao', 'recentes', 'menor-preco', 'nome'] as const;
export type Sort = typeof SORTS[number];

export interface CategorySummary {
  id: number;
  slug: string;
  name: string;
}

export interface Category extends CategorySummary {
  /** Classe do ícone (Font Awesome), ex.: fa-code. */
  icon: string;
  courseCount: number;
}

/** Curso importado de uma playlist do YouTube (ADR 0026): o crédito e os links vão para o autor. */
export interface CourseSource {
  kind: 'youtube';
  /** Nome do canal, exibido como autor. */
  channel: string;
  channelUrl: string;
  playlistUrl: string;
  /** false: retirado pelo autor ou sem atualização há mais de 30 dias. */
  available: boolean;
}

/** Aula de um curso importado: vídeo incorporado do YouTube. */
export interface CourseLesson {
  position: number;
  videoId: string;
  title: string;
  /** Segundos; null se o YouTube não informou. */
  duration: number | null;
}

export interface Course {
  id: number;
  name: string;
  /** Subtítulo de uma linha exibido no cartão. */
  headline: string | null;
  description: string;
  price: number;
  /** null: sem avaliação (curso importado). */
  rating: number | null;
  /** Duração em minutos. */
  duration: number | null;
  code: string | null;
  /** Data no formato YYYY-MM-DD, sem fuso. */
  releaseDate: string | null;
  imageUrl: string;
  level: Level;
  instructor: string | null;
  category: CategorySummary | null;
  /** null: curso cadastrado na plataforma. */
  source: CourseSource | null;
  /** Alunos matriculados. */
  students: number;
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
  headline?: string | null | undefined;
  level?: Level | undefined;
  instructor?: string | null | undefined;
  categoryId?: number | null | undefined;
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
  /** Slug da categoria. */
  category?: string | undefined;
  level?: Level | undefined;
  sort?: Sort | undefined;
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

/**
 * Ordem efetiva da vitrine: sem pedido explícito, relevância quando há texto e os mais populares
 * quando não há. Relevância sem texto não tem critério e vira populares.
 */
export function effectiveSort(sort: Sort | undefined, hasTerms: boolean): Sort {
  if (!sort) {
    return hasTerms ? 'relevancia' : 'populares';
  }
  return sort === 'relevancia' && !hasTerms ? 'populares' : sort;
}

export const courseNotFound = (id: number) => new DomainError('not_found', `Curso ${id} não encontrado.`);
export const duplicateCourseCode = (code: string) => new DomainError('conflict', `Já existe um curso com o código "${code}".`);
export const categoryNotFound = () => new DomainError('not_found', 'Categoria não encontrada.');
export const importedCourseIsReadOnly = () =>
  new DomainError('conflict', 'Este curso vem de uma playlist do YouTube e é atualizado pelo canal do autor; não pode ser editado nem excluído aqui.');
