import { Router, type CookieOptions } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';

import type { AuthService } from '../application/auth-service.js';
import type { ExternalLoginService, OAuthTransaction } from '../application/external-login-service.js';
import { ExternalLoginError, PROVIDERS, type ProviderId } from '../domain/user.js';
import { readCookie, setSessionCookie, type SessionCookie } from './session.js';

const TRANSACTION_MINUTES = 10;

const transactionSchema = z.object({
  provider: z.enum(PROVIDERS),
  state: z.string().min(32).max(64),
  nonce: z.string().min(32).max(64),
  codeVerifier: z.string().min(43).max(128),
  returnUrl: z.string().max(500)
});
type StoredTransaction = OAuthTransaction & { returnUrl: string };

/** Mesma regra do front: só caminho interno, nunca outro site (CWE-601). */
export function safeReturnUrl(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') && value.length <= 500
    ? value
    : '/courses';
}

/**
 * Cookie da transação OAuth: guarda state, nonce e code_verifier entre a ida ao provedor e a volta.
 * SameSite=Lax (e não Strict) porque a volta é uma navegação vinda do site do provedor; HttpOnly e,
 * com HTTPS, prefixo __Host-. Vale 10 minutos e é apagado na volta (uso único).
 */
export function transactionCookie(secure: boolean): { name: string; options: CookieOptions } {
  return {
    name: secure ? '__Host-mb_oauth' : 'mb_oauth',
    options: { httpOnly: true, secure, sameSite: 'lax', path: '/' }
  };
}

function decodeTransaction(raw: string | undefined): StoredTransaction | null {
  if (!raw) return null;
  try {
    const parsed = transactionSchema.safeParse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')));
    // Defesa em profundidade: o cookie é do servidor, mas o destino é conferido de novo na volta (CWE-601).
    return parsed.success ? { ...parsed.data, returnUrl: safeReturnUrl(parsed.data.returnUrl) } : null;
  } catch {
    return null;
  }
}

const providerParam = z.enum(PROVIDERS);
const queryText = (value: unknown) => (typeof value === 'string' && value.length <= 2048 ? value : undefined);

/**
 * GET /api/auth/oauth/:provedor/start   leva ao provedor (botão "Continuar com ...")
 * GET /api/auth/oauth/:provedor/callback volta do provedor, abre a sessão e redireciona para o site
 * As duas são navegações do navegador: em caso de falha, redirecionam para /login?erro=<motivo>.
 */
export function oauthRoutes(external: ExternalLoginService, auth: AuthService, session: SessionCookie, secure: boolean): Router {
  const router = Router();
  const cookie = transactionCookie(secure);
  const limiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, response) => response.redirect(302, '/login?erro=muitas-tentativas')
  });

  const parseProvider = (value: unknown): ProviderId | null => {
    const parsed = providerParam.safeParse(value);
    return parsed.success && external.isEnabled(parsed.data) ? parsed.data : null;
  };

  router.get('/:provider/start', limiter, (request, response) => {
    const provider = parseProvider(request.params.provider);
    if (!provider) {
      response.redirect(302, '/login?erro=provedor-indisponivel');
      return;
    }
    const { url, transaction } = external.begin(provider);
    const stored: StoredTransaction = { ...transaction, returnUrl: safeReturnUrl(request.query['returnUrl']) };
    response.cookie(cookie.name, Buffer.from(JSON.stringify(stored)).toString('base64url'), {
      ...cookie.options,
      maxAge: TRANSACTION_MINUTES * 60_000
    });
    response.redirect(302, url);
  });

  router.get('/:provider/callback', limiter, async (request, response) => {
    const stored = decodeTransaction(readCookie(request, cookie.name));
    response.clearCookie(cookie.name, cookie.options);
    const provider = parseProvider(request.params.provider);
    try {
      if (!provider) {
        throw new ExternalLoginError('provedor-indisponivel');
      }
      const user = await external.complete(provider, {
        code: queryText(request.query['code']),
        state: queryText(request.query['state']),
        error: queryText(request.query['error'])
      }, stored);
      const { token, expiresAt } = await auth.startSession(user);
      setSessionCookie(response, session, token, expiresAt);
      response.redirect(302, stored?.returnUrl ?? '/courses');
    } catch (error) {
      if (error instanceof ExternalLoginError) {
        if (error.code === 'provedor-indisponivel') {
          // Só a mensagem e o status: nunca código, token ou segredo do cliente.
          request.log.warn({ provider, err: error.cause ?? error }, 'Provedor de login falhou');
        }
        response.redirect(302, `/login?erro=${error.code}`);
        return;
      }
      request.log.error({ provider, err: error }, 'Erro no login externo');
      response.redirect(302, '/login?erro=provedor-indisponivel');
    }
  });

  return router;
}
