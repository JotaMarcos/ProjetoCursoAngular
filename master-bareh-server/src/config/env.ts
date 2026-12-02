import { z } from 'zod';

const port = z.coerce.number().int().min(1).max(65535);

export const databaseEnvSchema = z.object({
  PGHOST: z.string().min(1),
  PGPORT: port.default(5432),
  PGDATABASE: z.string().min(1),
  PGUSER: z.string().min(1),
  PGPASSWORD: z.string().min(1)
});

const apiEnvSchema = databaseEnvSchema.extend({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Padrão só local; no container, HOST=0.0.0.0 atrás do Nginx.
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: port.default(3100),
  // Quantidade de proxies confiáveis à frente da API (Nginx = 1); define o IP usado no rate limit.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(300),
  IMAGE_SEARCH: z.enum(['on', 'off']).default('on'),
  // Validade da sessão sem atividade; cada requisição autenticada renova o prazo.
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(8),
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(20).default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  // Cookie só por HTTPS. Padrão: ligado em produção; em desenvolvimento o ng serve usa HTTP.
  COOKIE_SECURE: z.enum(['true', 'false']).optional()
}).transform(env => ({ ...env, COOKIE_SECURE: (env.COOKIE_SECURE ?? String(env.NODE_ENV === 'production')) === 'true' }));

// Primeiro administrador, criado pelo setup só se ainda não existir; opcional.
export const adminEnvSchema = z.object({
  ADMIN_EMAIL: z.email().max(254).optional(),
  ADMIN_PASSWORD: z.string().min(12).max(200).optional()
}).refine(env => Boolean(env.ADMIN_EMAIL) === Boolean(env.ADMIN_PASSWORD), {
  message: 'Defina ADMIN_EMAIL e ADMIN_PASSWORD juntos.'
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type ApiEnv = z.infer<typeof apiEnvSchema>;
export type AdminEnv = z.infer<typeof adminEnvSchema>;

// Falha rápida na inicialização, com a lista do que está errado.
export function parseEnv<T extends z.ZodType>(schema: T, source: NodeJS.ProcessEnv = process.env): z.infer<T> {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new Error(`Configuração inválida nas variáveis de ambiente:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const loadApiEnv = (source?: NodeJS.ProcessEnv): ApiEnv => parseEnv(apiEnvSchema, source);
export const loadDatabaseEnv = (source?: NodeJS.ProcessEnv): DatabaseEnv => parseEnv(databaseEnvSchema, source);
export const loadAdminEnv = (source?: NodeJS.ProcessEnv): AdminEnv => parseEnv(adminEnvSchema, source);
