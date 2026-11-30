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
  IMAGE_SEARCH: z.enum(['on', 'off']).default('on')
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type ApiEnv = z.infer<typeof apiEnvSchema>;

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
