import { z } from 'zod';

import { COURSE_PAGE } from '../domain/course.js';

/** Query string da listagem: ?q=angular&page=2&pageSize=12. Parâmetros desconhecidos são ignorados. */
export const courseQuerySchema = z.object({
  q: z.string().trim().max(200).default(''),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(COURSE_PAGE.maxSize).default(COURSE_PAGE.defaultSize)
}).transform(({ q, page, pageSize }) => ({ text: q, page, pageSize }));

// Formulários enviam "" para campo opcional vazio: tratado como ausente.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(value => (value === '' ? undefined : value), schema.nullish());

/**
 * Lista de campos permitidos (z.object descarta o resto): bloqueia mass assignment
 * e prototype pollution (OWASP A01:2025 e A08:2025; CWE-915 e CWE-1321).
 */
export const courseInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  price: z.number().min(0).max(100000),
  rating: z.number().min(0).max(5),
  duration: optional(z.number().int().min(0).max(100000)),
  code: optional(z.string().trim().max(20).regex(/^[A-Za-z0-9-]+$/, 'Use apenas letras, números e hífen')),
  releaseDate: optional(z.iso.date()),
  // Só imagens locais ou HTTPS: rejeita javascript:, data: e http (CWE-79).
  imageUrl: optional(z.string().trim().max(300).regex(/^(\/assets\/[\w\-./]+|https:\/\/[^\s"'<>]+)$/, 'URL de imagem não permitida'))
});
