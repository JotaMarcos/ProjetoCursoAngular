// Contrato da API (/api/courses). Campos opcionais chegam como null.
// "!": os valores vêm da API; new Course() gera o formulário vazio de cadastro.
export class Course {
  id!: number;
  name!: string;
  imageUrl!: string;
  price!: number;
  code!: string | null;
  /** Duração em minutos. */
  duration!: number | null;
  rating!: number;
  /** Data no formato YYYY-MM-DD. */
  releaseDate!: string | null;
  description!: string;
}

/** Resposta paginada de GET /api/courses. */
export interface CoursePage {
  items: Course[];
  total: number;
  page: number;
  pageSize: number;
}
