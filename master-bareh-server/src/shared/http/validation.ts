import { z } from 'zod';

// Mensagens de validação em português.
z.config(z.locales.pt());

export class ValidationError extends Error {
  constructor(readonly errors: string[]) {
    super('Dados inválidos.');
    this.name = 'ValidationError';
  }
}

/** Valida e devolve o dado tipado; em caso de erro lista um problema por campo. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(result.error.issues.map(issue => {
      const field = issue.path.join('.');
      return field ? `Campo "${field}": ${issue.message}` : issue.message;
    }));
  }
  return result.data;
}
