import { Router, type Request, type RequestHandler, type Response } from 'express';

import type { Actor } from '../../../shared/actor.js';
import { idParamSchema } from '../../../shared/http/schemas.js';
import { parse } from '../../../shared/http/validation.js';
import type { CourseService } from '../application/course-service.js';
import { courseInputSchema, courseQuerySchema } from './course-schemas.js';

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
