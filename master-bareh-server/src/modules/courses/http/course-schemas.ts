import { z } from 'zod';

import { COURSE_PAGE, LEVELS, SORTS } from '../domain/course.js';
import { PROGRESS_MAX, PROGRESS_MIN } from '../domain/enrollment.js';

// Vazio na query string (?level=) conta como ausente.
const emptyAsUndefined = (value: unknown) => (value === '' ? undefined : value);

/**
 * Query string da vitrine: ?q=angular&category=dados&level=iniciante&sort=populares&page=2&pageSize=12.
 * Parâmetros desconhecidos são ignorados.
 */
export const courseQuerySchema = z.object({
  q: z.string().trim().max(200).default(''),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(COURSE_PAGE.maxSize).default(COURSE_PAGE.defaultSize),
  category: z.preprocess(emptyAsUndefined, z.string().regex(/^[a-z0-9-]{1,40}$/).optional()),
  level: z.preprocess(emptyAsUndefined, z.enum(LEVELS).optional()),
  sort: z.preprocess(emptyAsUndefined, z.enum(SORTS).optional())
}).transform(({ q, ...filters }) => ({ text: q, ...filters }));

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
  // Só imagens locais ou HTTPS dos domínios liberados na CSP: rejeita javascript:, data:, http (CWE-79)
  // e imagem de terceiros, que serviria de pixel de rastreio onde a CSP não estivesse (CWE-20).
  imageUrl: optional(z.string().trim().max(300).regex(
    /^(\/assets\/[\w\-./]+|https:\/\/(upload\.wikimedia\.org|thumb\.wikimedia\.org|i\.ytimg\.com)\/[^\s"'<>]+)$/,
    'Use uma imagem da Wikipedia (upload.wikimedia.org) ou deixe em branco para buscar automaticamente.'
  )),
  headline: optional(z.string().trim().min(1).max(160)),
  level: z.enum(LEVELS).optional(),
  instructor: optional(z.string().trim().min(1).max(100)),
  categoryId: optional(z.number().int().min(1).max(32_767))
});

export const progressSchema = z.object({
  progress: z.number().int().min(PROGRESS_MIN).max(PROGRESS_MAX)
});
