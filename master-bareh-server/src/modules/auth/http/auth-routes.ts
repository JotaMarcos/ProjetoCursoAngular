import { Router, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';

import { parse } from '../../../shared/http/validation.js';
import type { AuthService, NewSession } from '../application/auth-service.js';
import type { UserService } from '../application/user-service.js';
import { authenticationRequired, type ProviderId } from '../domain/user.js';
import { loginSchema, registrationSchema } from './auth-schemas.js';
import { clearSessionCookie, readCookie, setSessionCookie, type SessionCookie } from './session.js';

export interface AuthRouteOptions {
  /** DEMO_ACCOUNTS=on: a tela de login mostra o botão "Experimentar como aluno" (ADR 0021). */
  demoEnabled: boolean;
  /** Provedores configurados: só esses botões aparecem (ADR 0022). */
  providers: ProviderId[];
}

export function authRoutes(auth: AuthService, users: UserService, cookie: SessionCookie, options: AuthRouteOptions): Router {
  const router = Router();

  // Além do bloqueio por conta: limita tentativas por IP contra várias contas (credential stuffing).
  const loginLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 20,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitas tentativas de login. Tente novamente em alguns minutos.' }
  });
  // Cadastro em massa (contas falsas) e sondagem de e-mails já usados.
  const registrationLimiter = rateLimit({
    windowMs: 60 * 60_000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitos cadastros a partir desta rede. Tente novamente mais tarde.' }
  });

  const respondWithSession = (response: Response, { token, user, expiresAt }: NewSession, status = 200) => {
    setSessionCookie(response, cookie, token, expiresAt);
    response.status(status).json(user);
  };

  /** O que a tela de login oferece; nada de segredo aqui. */
  router.get('/options', (_request, response) => {
    response.json({ registration: true, demo: options.demoEnabled, providers: options.providers });
  });

  router.post('/login', loginLimiter, async (request, response) => {
    const { login, password } = parse(loginSchema, request.body);
    respondWithSession(response, await auth.login(login, password));
  });

  router.post('/register', registrationLimiter, async (request, response) => {
    const user = await users.register(parse(registrationSchema, request.body));
    respondWithSession(response, await auth.startSession(user), 201);
  });

  router.post('/demo', loginLimiter, async (_request, response) => {
    respondWithSession(response, await auth.loginDemo());
  });

  router.post('/logout', async (request, response) => {
    await auth.logout(readCookie(request, cookie.name));
    clearSessionCookie(response, cookie);
    response.status(204).end();
  });

  router.get('/me', (_request, response) => {
    const user = response.locals.user;
    if (!user) {
      throw authenticationRequired();
    }
    response.json(user);
  });

  return router;
}
