// Contrato da API (/api/courses). Campos opcionais chegam como null.
export class Course {
  id: number;
  name: string;
  imageUrl: string;
  price: number;
  code: string | null;
  /** Duração em minutos. */
  duration: number | null;
  rating: number;
  /** Data no formato YYYY-MM-DD. */
  releaseDate: string | null;
  description: string;
}
