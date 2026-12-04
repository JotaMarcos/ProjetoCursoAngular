import { z } from 'zod';

import { PERSONAL_DATA_SECRET_MIN_LENGTH } from '../shared/crypto/personal-data-cipher.js';

const port = z.coerce.number().int().min(1).max(65535);

export const databaseEnvSchema = z.object({
  PGHOST: z.string().min(1),
  PGPORT: port.default(5432),
  PGDATABASE: z.string().min(1),
  PGUSER: z.string().min(1),
  PGPASSWORD: z.string().min(1)
});

// Mesma regra do domínio (USERNAME_PATTERN); repetida aqui porque config não importa módulos.
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, 'use de 3 a 40 letras minúsculas, números e hífen');

// Chave de e-mail e nome cifrados (ADR 0020). Gerar com:
// node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
// Perder ou trocar este valor torna os dados pessoais ilegíveis: guardar como a senha do banco.
export const personalDataEnvSchema = z.object({
  PERSONAL_DATA_SECRET: z.string().min(PERSONAL_DATA_SECRET_MIN_LENGTH, `use ao menos ${PERSONAL_DATA_SECRET_MIN_LENGTH} caracteres aleatórios`),
  PERSONAL_DATA_KEY_ID: z.string().regex(/^[A-Za-z0-9_-]{1,16}$/).default('1')
});

// Conta de demonstração do aluno (ADR 0021). Desligada por padrão; nunca ligar em produção.
const demoEnvSchema = z.object({
  DEMO_ACCOUNTS: z.enum(['on', 'off']).default('off'),
  DEMO_STUDENT_USERNAME: username.default('aluno-master-bareh')
});

// Vazio conta como ausente: o Render e o Compose entregam "" para variável não preenchida.
const optionalText = z.string().trim().transform(value => value || undefined).optional();

// Login com provedores (ADR 0022). Cada provedor liga quando tem os dois valores; PUBLIC_URL monta
// o endereço de retorno registrado no provedor: <PUBLIC_URL>/api/auth/oauth/<provedor>/callback.
const oauthEnvSchema = z.object({
  PUBLIC_URL: z.url().refine(url => /^https?:\/\/[^/]+$/.test(url), 'use só esquema e domínio, sem barra no fim (ex.: https://master-bareh.netlify.app)').optional()
    .or(z.literal('').transform(() => undefined)),
  GOOGLE_CLIENT_ID: optionalText,
  GOOGLE_CLIENT_SECRET: optionalText,
  MICROSOFT_CLIENT_ID: optionalText,
  MICROSOFT_CLIENT_SECRET: optionalText,
  // "consumers": só contas pessoais (Outlook.com, Hotmail), com e-mail verificado.
  MICROSOFT_TENANT: z.string().regex(/^(consumers|organizations|common|[0-9a-f-]{36})$/).default('consumers'),
  GITHUB_CLIENT_ID: optionalText,
  GITHUB_CLIENT_SECRET: optionalText
});

const apiEnvSchema = databaseEnvSchema.extend(personalDataEnvSchema.shape).extend(demoEnvSchema.shape).extend(oauthEnvSchema.shape).extend({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Padrão só local; no container, HOST=0.0.0.0 atrás do Nginx.
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: port.default(3100),
  // Quantidade de proxies confiáveis à frente da API (Nginx = 1); define o IP usado no rate limit.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(300),
  IMAGE_SEARCH: z.enum(['on', 'off']).default('on'),
  // Catálogo a partir de playlists do YouTube (ADR 0026). Sem chave, nada é importado nem atualizado.
  YOUTUBE_API_KEY: z.string().trim().regex(/^[A-Za-z0-9_-]{20,100}$/, 'chave da YouTube Data API inválida').optional()
    .or(z.literal('').transform(() => undefined)),
  // Validade da sessão sem atividade; cada requisição autenticada renova o prazo.
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(8),
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(20).default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  // Cookie só por HTTPS. Padrão: ligado em produção; em desenvolvimento o ng serve usa HTTP.
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  // Domínios que podem enviar POST/PUT/PATCH/DELETE além do próprio host da API, separados por vírgula.
  // Necessário quando um proxy em outro domínio repassa /api (ex.: Netlify -> Render; ADR 0018).
  ALLOWED_ORIGINS: z.string().default('').transform(value => value.split(',').map(host => host.trim().toLowerCase()).filter(Boolean))
    .pipe(z.array(z.string().regex(/^[a-z0-9.-]+$/, 'use só o domínio, sem https:// nem porta (ex.: master-bareh.netlify.app)')))
}).superRefine((env, context) => {
  for (const provider of ['GOOGLE', 'MICROSOFT', 'GITHUB'] as const) {
    const id = env[`${provider}_CLIENT_ID`];
    const secret = env[`${provider}_CLIENT_SECRET`];
    if (Boolean(id) !== Boolean(secret)) {
      context.addIssue({ code: 'custom', path: [`${provider}_CLIENT_SECRET`], message: `defina ${provider}_CLIENT_ID e ${provider}_CLIENT_SECRET juntos` });
    }
    if (id && !env.PUBLIC_URL) {
      context.addIssue({ code: 'custom', path: ['PUBLIC_URL'], message: 'obrigatória quando há provedor de login configurado' });
    }
  }
}).transform(env => ({ ...env, COOKIE_SECURE: (env.COOKIE_SECURE ?? String(env.NODE_ENV === 'production')) === 'true' }));

// Primeiro administrador, criado pelo setup só se ainda não existir; opcional.
export const adminEnvSchema = z.object({
  ADMIN_EMAIL: z.email().max(254).optional(),
  ADMIN_PASSWORD: z.string().min(12).max(200).optional(),
  ADMIN_USERNAME: username.default('admin'),
  ADMIN_NAME: z.string().trim().min(2).max(100).default('Administrador')
}).extend(demoEnvSchema.shape).extend({
  // Só a demo aceita 8 caracteres. Com DEMO_ACCOUNTS=on e sem ela, o setup avisa e não cria a conta:
  // uma variável esquecida no painel não pode derrubar o deploy inteiro.
  DEMO_STUDENT_PASSWORD: z.string().min(8).max(200).optional()
}).refine(env => Boolean(env.ADMIN_EMAIL) === Boolean(env.ADMIN_PASSWORD), {
  message: 'Defina ADMIN_EMAIL e ADMIN_PASSWORD juntos.'
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type ApiEnv = z.infer<typeof apiEnvSchema>;
export type AdminEnv = z.infer<typeof adminEnvSchema>;
export type PersonalDataEnv = z.infer<typeof personalDataEnvSchema>;

/**
 * Provedores como o Render entregam a conexão como URL (DATABASE_URL). Ela vira PGHOST, PGPORT,
 * PGDATABASE, PGUSER e PGPASSWORD; variáveis PG* definidas explicitamente têm prioridade.
 * A mensagem de erro nunca repete a URL, que contém a senha.
 */
export function expandDatabaseUrl(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const raw = source['DATABASE_URL'];
  if (!raw) {
    return source;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('Configuração inválida nas variáveis de ambiente:\nDATABASE_URL não é uma URL válida.');
  }
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('Configuração inválida nas variáveis de ambiente:\nDATABASE_URL deve começar com postgresql://.');
  }
  const fromUrl: NodeJS.ProcessEnv = {
    PGHOST: url.hostname,
    PGDATABASE: decodeURIComponent(url.pathname.replace(/^\//, '')),
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password)
  };
  if (url.port) {
    fromUrl['PGPORT'] = url.port;
  }
  return { ...fromUrl, ...source };
}

// Falha rápida na inicialização, com a lista do que está errado.
export function parseEnv<T extends z.ZodType>(schema: T, source: NodeJS.ProcessEnv = process.env): z.infer<T> {
  const result = schema.safeParse(expandDatabaseUrl(source));
  if (!result.success) {
    throw new Error(`Configuração inválida nas variáveis de ambiente:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const loadApiEnv = (source?: NodeJS.ProcessEnv): ApiEnv => parseEnv(apiEnvSchema, source);
export const loadDatabaseEnv = (source?: NodeJS.ProcessEnv): DatabaseEnv => parseEnv(databaseEnvSchema, source);
export const loadAdminEnv = (source?: NodeJS.ProcessEnv): AdminEnv => parseEnv(adminEnvSchema, source);
export const loadPersonalDataEnv = (source?: NodeJS.ProcessEnv): PersonalDataEnv => parseEnv(personalDataEnvSchema, source);
