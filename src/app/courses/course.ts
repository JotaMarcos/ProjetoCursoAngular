// Contrato da API (/api/courses, /api/categories, /api/enrollments). Campos opcionais chegam como null.
// "!": os valores vêm da API; new Course() gera o formulário vazio de cadastro.

export type Level = 'iniciante' | 'intermediario' | 'avancado' | 'todos';
export type Sort = 'relevancia' | 'populares' | 'avaliacao' | 'recentes' | 'menor-preco' | 'nome';

export interface CategorySummary {
  id: number;
  slug: string;
  name: string;
}

export interface Category extends CategorySummary {
  /** Classe do ícone Font Awesome, ex.: fa-code. */
  icon: string;
  courseCount: number;
}

export class Course {
  id!: number;
  name!: string;
  /** Subtítulo de uma linha. */
  headline: string | null = null;
  imageUrl!: string;
  price!: number;
  code!: string | null;
  /** Duração em minutos. */
  duration!: number | null;
  rating!: number;
  /** Data no formato YYYY-MM-DD. */
  releaseDate!: string | null;
  description!: string;
  level: Level = 'todos';
  instructor: string | null = null;
  category: CategorySummary | null = null;
  /** Só no envio do formulário: a API devolve "category". */
  categoryId?: number | null;
  /** Alunos matriculados. */
  students = 0;
}

/** Resposta paginada de GET /api/courses. */
export interface CoursePage {
  items: Course[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CourseFilters {
  category?: string | null;
  level?: Level | null;
  sort?: Sort | null;
}

export interface Enrollment {
  course: Course;
  /** De 0 a 100. */
  progress: number;
  enrolledAt: string;
  completedAt: string | null;
}

export const LEVELS: Level[] = ['iniciante', 'intermediario', 'avancado', 'todos'];

// Funções em vez de mapas constantes: declarações de função são elevadas (hoisting) e ficam
// disponíveis mesmo quando os chunks do bundle de testes carregam em outra ordem.
export function levelLabel(level: Level): string {
  switch (level) {
    case 'iniciante': return 'Iniciante';
    case 'intermediario': return 'Intermediário';
    case 'avancado': return 'Avançado';
    default: return 'Todos os níveis';
  }
}

export function sortLabel(sort: Sort): string {
  switch (sort) {
    case 'relevancia': return 'Mais relevantes';
    case 'populares': return 'Mais populares';
    case 'avaliacao': return 'Mais bem avaliados';
    case 'recentes': return 'Mais recentes';
    case 'menor-preco': return 'Menor preço';
    default: return 'Nome (A a Z)';
  }
}

/** "1 h 30 min", "45 min" ou "" quando não informado: mais fácil de ler do que minutos soltos. */
export function durationLabel(minutes: number | null): string {
  if (!minutes) {
    return '';
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) {
    return `${rest} min`;
  }
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export function studentsLabel(value: number | null | undefined): string {
  // Tolerante a resposta sem o campo (API de versão anterior durante um deploy).
  const students = Number(value) || 0;
  if (students === 0) {
    return 'Seja o primeiro aluno';
  }
  return students === 1 ? '1 aluno' : `${students.toLocaleString('pt-BR')} alunos`;
}
