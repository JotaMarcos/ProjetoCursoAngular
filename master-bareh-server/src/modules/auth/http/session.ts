import type { CookieOptions, Request, RequestHandler, Response } from 'express';

import type { Actor } from '../../../shared/actor.js';
import type { AuthService } from '../application/auth-service.js';
import { authenticationRequired, notAllowed, type User } from '../domain/user.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- ampliação dos tipos do Express só é possível por namespace
  namespace Express {
    interface Locals {
      /** Preenchido pelo sessionMiddleware quando há sessão válida. */
      user?: User;
    }
  }
}

export interface SessionCookie {
  name: string;
  options: CookieOptions;
}

/**
 * Com HTTPS usa o prefixo __Host-: o navegador só aceita o cookie com Secure, Path=/ e sem Domain,
 * o que impede um subdomínio de sobrescrevê-lo. HttpOnly protege contra roubo por XSS e
 * SameSite=Strict impede o envio a partir de outro site (CSRF).
 */
export function sessionCookie(secure: boolean): SessionCookie {
  return {
    name: secure ? '__Host-mb_session' : 'mb_session',
    options: { httpOnly: true, secure, sameSite: 'strict', path: '/' }
  };
}

export function readCookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const separator = part.indexOf('=');
    if (separator > 0 && part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return undefined;
}

export function setSessionCookie(response: Response, cookie: SessionCookie, token: string, expiresAt: Date): void {
  response.cookie(cookie.name, token, { ...cookie.options, expires: expiresAt });
}

export function clearSessionCookie(response: Response, cookie: SessionCookie): void {
  response.clearCookie(cookie.name, cookie.options);
}

/** Identifica o usuário pelo cookie em toda requisição; rotas públicas seguem funcionando sem login. */
export function sessionMiddleware(auth: AuthService, cookie: SessionCookie): RequestHandler {
  return async (request, response, next) => {
    const token = readCookie(request, cookie.name);
    const session = await auth.authenticate(token);
    if (session) {
      response.locals.user = session.user;
      if (session.renewed) {
        setSessionCookie(response, cookie, token!, session.expiresAt);
      }
    } else if (token) {
      // Cookie vencido ou revogado: remove do navegador.
      clearSessionCookie(response, cookie);
    }
    next();
  };
}

export function requireUser(check: (user: User) => boolean = () => true): RequestHandler {
  return (_request, response, next) => {
    const user = response.locals.user;
    if (!user) {
      throw authenticationRequired();
    }
    if (!check(user)) {
      throw notAllowed();
    }
    next();
  };
}

export function actorOf(request: Request, response: Response): Actor {
  return { userId: response.locals.user!.id, requestId: typeof request.id === 'string' ? request.id : null };
}

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Defesa em profundidade contra CSRF, além do SameSite=Strict: em métodos que alteram dados,
 * um cabeçalho Origin de outro host é recusado (OWASP CSRF Prevention Cheat Sheet).
 * Compara só o nome do host, porque o Nginx repassa o Host sem a porta.
 * allowedHosts: domínios de um proxy confiável que repassa /api a partir de outro host
 * (ex.: o site no Netlify chamando a API no Render; ADR 0018). Lista explícita, nunca curinga.
 */
export function sameOriginOnly(allowedHosts: readonly string[] = []): RequestHandler {
  const allowed = new Set(allowedHosts.map(host => host.toLowerCase()));
  return (request, response, next) => {
    const origin = request.headers.origin;
    if (!UNSAFE_METHODS.has(request.method) || !origin) {
      next();
      return;
    }
    const host = (request.headers.host ?? '').replace(/:\d+$/, '').toLowerCase();
    let originHost = '';
    try {
      originHost = new URL(origin).hostname.toLowerCase();
    } catch {
      // Origin inválido ("null", texto qualquer): tratado como outra origem.
    }
    if (!originHost || (originHost !== host && !allowed.has(originHost))) {
      response.status(403).json({ error: 'Origem da requisição não permitida.' });
      return;
    }
    next();
  };
}
