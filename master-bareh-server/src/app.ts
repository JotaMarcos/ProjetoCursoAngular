import { randomUUID } from 'node:crypto';

import express, { type Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import type { Kysely } from 'kysely';
import { pinoHttp } from 'pino-http';

import type { ApiEnv } from './config/env.js';
import { AuthService } from './modules/auth/application/auth-service.js';
import { ExternalLoginService } from './modules/auth/application/external-login-service.js';
import type { IdentityProvider, PasswordHasher } from './modules/auth/application/ports.js';
import { UserService } from './modules/auth/application/user-service.js';
import { permissions } from './modules/auth/domain/user.js';
import { authRoutes } from './modules/auth/http/auth-routes.js';
import { oauthRoutes } from './modules/auth/http/oauth-routes.js';
import { actorOf, requireUser, sameOriginOnly, sessionCookie, sessionMiddleware } from './modules/auth/http/session.js';
import { userRoutes } from './modules/auth/http/user-routes.js';
import { PgSessionStore } from './modules/auth/infrastructure/pg-session-store.js';
import { PgUserRepository } from './modules/auth/infrastructure/pg-user-repository.js';
import { ScryptPasswordHasher } from './modules/auth/infrastructure/scrypt-password-hasher.js';
import { CourseService } from './modules/courses/application/course-service.js';
import { EnrollmentService } from './modules/courses/application/enrollment-service.js';
import type { ImageFinder } from './modules/courses/application/ports.js';
import { categoryRoutes, courseRoutes, enrollmentRoutes } from './modules/courses/http/course-routes.js';
import { PgCourseRepository } from './modules/courses/infrastructure/pg-course-repository.js';
import { PgEnrollmentRepository } from './modules/courses/infrastructure/pg-enrollment-repository.js';
import { healthRoutes } from './modules/health/health-routes.js';
import { ReportService } from './modules/reports/application/report-service.js';
import { reportRoutes } from './modules/reports/http/report-routes.js';
import { PgReportRepository } from './modules/reports/infrastructure/pg-report-repository.js';
import type { PersonalDataCipher } from './shared/crypto/personal-data-cipher.js';
import type { Database } from './shared/db/schema.js';
import { errorHandler, notFoundHandler } from './shared/http/error-handler.js';
import type { Logger } from './shared/logger.js';

export interface AppDependencies {
  env: Pick<ApiEnv, 'TRUST_PROXY' | 'RATE_LIMIT_PER_MINUTE' | 'SESSION_TTL_HOURS' | 'LOGIN_MAX_ATTEMPTS' | 'LOGIN_LOCK_MINUTES' | 'COOKIE_SECURE' | 'ALLOWED_ORIGINS' | 'DEMO_ACCOUNTS' | 'DEMO_STUDENT_USERNAME'>;
  db: Kysely<Database>;
  /** Cifra e-mail e nome dos usuários (ADR 0020). */
  cipher: PersonalDataCipher;
  logger: Logger;
  imageFinder: ImageFinder;
  /** Os testes injetam parâmetros mais leves; em produção, os da OWASP. */
  passwordHasher?: PasswordHasher;
  /** Google, Microsoft e GitHub configurados (ADR 0022); vazio desliga o login externo. */
  identityProviders?: IdentityProvider[];
}

const REQUEST_ID = /^[\w-]{1,64}$/;

/** Monta a aplicação com as dependências injetadas (composição raiz; os testes trocam os adaptadores). */
export function createApp({ env, db, cipher, logger, imageFinder, passwordHasher = new ScryptPasswordHasher(), identityProviders = [] }: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(pinoHttp({
    logger,
    // Reaproveita o id gerado pelo Nginx para correlacionar os dois logs.
    genReqId: (request, response) => {
      const incoming = request.headers['x-request-id'];
      const id = typeof incoming === 'string' && REQUEST_ID.test(incoming) ? incoming : randomUUID();
      response.setHeader('X-Request-Id', id);
      return id;
    },
    serializers: {
      // Retorno do login externo: code e state ficam fora do log (CWE-532).
      req: request => ({ id: request.id, method: request.method, url: request.url?.startsWith('/api/auth/oauth/') ? request.url.split('?')[0] : request.url }),
      res: response => ({ statusCode: response.statusCode })
    },
    autoLogging: { ignore: request => request.url?.startsWith('/api/health') ?? false }
  }));
  app.use(helmet());

  app.use('/api/health', healthRoutes(db));

  app.use(rateLimit({
    windowMs: 60_000,
    limit: env.RATE_LIMIT_PER_MINUTE,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitas requisições. Tente novamente em instantes.' }
  }));
  app.use(express.json({ limit: '10kb' }));
  app.use(sameOriginOnly(env.ALLOWED_ORIGINS));
  // Respostas da API podem ter dados pessoais (/auth/me, /users): nenhum cache, nem do navegador nem de proxy (CWE-525).
  app.use('/api', (_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });

  const users = new PgUserRepository(db, cipher);
  const sessions = new PgSessionStore(db, cipher);
  const demoEnabled = env.DEMO_ACCOUNTS === 'on';
  const auth = new AuthService(users, sessions, passwordHasher, {
    sessionTtlHours: env.SESSION_TTL_HOURS,
    maxFailedAttempts: env.LOGIN_MAX_ATTEMPTS,
    lockMinutes: env.LOGIN_LOCK_MINUTES,
    demoUsername: demoEnabled ? env.DEMO_STUDENT_USERNAME : null
  });
  const userService = new UserService(users, sessions, passwordHasher);
  const external = new ExternalLoginService(identityProviders, users);
  const cookie = sessionCookie(env.COOKIE_SECURE);
  app.use(sessionMiddleware(auth, cookie));

  app.use('/api/auth/oauth', oauthRoutes(external, auth, cookie, env.COOKIE_SECURE));
  app.use('/api/auth', authRoutes(auth, userService, cookie, { demoEnabled, providers: external.enabled() }));
  app.use('/api/users', userRoutes(userService));
  const courseService = new CourseService(new PgCourseRepository(db), imageFinder);
  app.use('/api/categories', categoryRoutes(courseService));
  app.use('/api/enrollments', enrollmentRoutes({
    service: new EnrollmentService(new PgEnrollmentRepository(db)),
    canEnroll: requireUser(),
    actorOf
  }));
  app.use('/api/dashboard', reportRoutes({
    service: new ReportService(new PgReportRepository(db)),
    canView: requireUser(permissions.manageUsers)
  }));
  app.use('/api/courses', courseRoutes({
    service: courseService,
    canEdit: requireUser(permissions.editCourses),
    canDelete: requireUser(permissions.deleteCourses),
    actorOf
  }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
