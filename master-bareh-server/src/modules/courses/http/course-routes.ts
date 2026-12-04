import { Router, type Request, type RequestHandler, type Response } from 'express';

import type { Actor } from '../../../shared/actor.js';
import { idParamSchema } from '../../../shared/http/schemas.js';
import { parse } from '../../../shared/http/validation.js';
import type { CourseService } from '../application/course-service.js';
import type { EnrollmentService } from '../application/enrollment-service.js';
import { courseInputSchema, courseQuerySchema, progressSchema } from './course-schemas.js';

export interface CourseRouteDeps {
  service: CourseService;
  /** Cadastro e edição: a composição raiz define quais perfis passam. */
  canEdit: RequestHandler;
  /** Exclusão. */
  canDelete: RequestHandler;
  actorOf: (request: Request, response: Response) => Actor;
}

// Autorização e identidade chegam por parâmetro, montadas na composição raiz (ADR 0012):
// este módulo não importa o módulo de autenticação.
// Leitura pública; cadastro e edição para editor ou admin; exclusão só para admin.
export function courseRoutes({ service, canEdit, canDelete, actorOf }: CourseRouteDeps): Router {
  const router = Router();

  router.get('/', async (request, response) => {
    response.json(await service.search(parse(courseQuerySchema, request.query)));
  });

  router.get('/:id', async (request, response) => {
    response.json(await service.get(parse(idParamSchema, request.params.id)));
  });

  // Aulas públicas, sem login: a política do YouTube não permite condicionar o vídeo incorporado
  // a outra ação além do play (ADR 0026).
  router.get('/:id/lessons', async (request, response) => {
    response.json(await service.lessons(parse(idParamSchema, request.params.id)));
  });

  router.post('/', canEdit, async (request, response) => {
    const created = await service.create(parse(courseInputSchema, request.body), actorOf(request, response));
    response.status(201).location(`${request.baseUrl}/${created.id}`).json(created);
  });

  // O id vem sempre da URL; um "id" no corpo é descartado pelo schema.
  router.put('/:id', canEdit, async (request, response) => {
    const id = parse(idParamSchema, request.params.id);
    response.json(await service.update(id, parse(courseInputSchema, request.body), actorOf(request, response)));
  });

  router.delete('/:id', canDelete, async (request, response) => {
    await service.remove(parse(idParamSchema, request.params.id), actorOf(request, response));
    response.status(204).end();
  });

  return router;
}

/** Categorias da vitrine, públicas. */
export function categoryRoutes(service: CourseService): Router {
  const router = Router();
  router.get('/', async (_request, response) => {
    response.json(await service.categories());
  });
  return router;
}

export interface EnrollmentRouteDeps {
  service: EnrollmentService;
  /** Qualquer pessoa logada; a composição raiz define a regra. */
  canEnroll: RequestHandler;
  actorOf: (request: Request, response: Response) => Actor;
}

/**
 * Matrículas da pessoa logada (ADR 0023). O usuário vem sempre da sessão, nunca da URL ou do corpo:
 * não há como ver ou alterar a matrícula de outra pessoa (IDOR, CWE-639).
 */
export function enrollmentRoutes({ service, canEnroll, actorOf }: EnrollmentRouteDeps): Router {
  const router = Router();
  router.use(canEnroll);

  router.get('/', async (request, response) => {
    response.json(await service.mine(actorOf(request, response)));
  });

  /** Painel do aluno: números, "continue de onde parou" e recomendações. */
  router.get('/summary', async (request, response) => {
    response.json(await service.summary(actorOf(request, response)));
  });

  // PUT: matricular é idempotente; repetir não cria outra matrícula.
  router.put('/:courseId', async (request, response) => {
    const courseId = parse(idParamSchema, request.params.courseId);
    const { enrollment, created } = await service.enroll(courseId, actorOf(request, response));
    response.status(created ? 201 : 200).json(enrollment);
  });

  router.patch('/:courseId', async (request, response) => {
    const courseId = parse(idParamSchema, request.params.courseId);
    const { progress } = parse(progressSchema, request.body);
    response.json(await service.updateProgress(courseId, progress, actorOf(request, response)));
  });

  router.delete('/:courseId', async (request, response) => {
    await service.cancel(parse(idParamSchema, request.params.courseId), actorOf(request, response));
    response.status(204).end();
  });

  return router;
}