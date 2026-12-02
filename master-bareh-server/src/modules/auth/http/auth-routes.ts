import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import { parse } from '../../../shared/http/validation.js';
import type { AuthService } from '../application/auth-service.js';
import { authenticationRequired } from '../domain/user.js';
import { loginSchema } from './auth-schemas.js';
import { clearSessionCookie, readCookie, setSessionCookie, type SessionCookie } from './session.js';

export function authRoutes(auth: AuthService, cookie: SessionCookie): Router {
  const router = Router();

  // Além do bloqueio por conta: limita tentativas por IP contra vários e-mails (credential stuffing).
  const loginLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 20,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitas tentativas de login. Tente novamente em alguns minutos.' }
  });

  router.post('/login', loginLimiter, async (request, response) => {
    const { email, password } = parse(loginSchema, request.body);
    const { token, user, expiresAt } = await auth.login(email, password);
    setSessionCookie(response, cookie, token, expiresAt);
    response.json(user);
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
