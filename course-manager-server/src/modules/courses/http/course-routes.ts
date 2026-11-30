import { Router } from 'express';

import { parse } from '../../../shared/http/validation.js';
import type { CourseService } from '../application/course-service.js';
import { courseInputSchema, idParamSchema } from './course-schemas.js';

export function courseRoutes(service: CourseService): Router {
  const router = Router();

  router.get('/', async (_request, response) => {
    response.json(await service.list());
  });

  router.get('/:id', async (request, response) => {
    response.json(await service.get(parse(idParamSchema, request.params.id)));
  });

  router.post('/', async (request, response) => {
    const created = await service.create(parse(courseInputSchema, request.body));
    response.status(201).location(`${request.baseUrl}/${created.id}`).json(created);
  });

  // O id vem sempre da URL; um "id" no corpo é descartado pelo schema.
  router.put('/:id', async (request, response) => {
    const id = parse(idParamSchema, request.params.id);
    response.json(await service.update(id, parse(courseInputSchema, request.body)));
  });

  router.delete('/:id', async (request, response) => {
    await service.remove(parse(idParamSchema, request.params.id));
    response.status(204).end();
  });

  return router;
}
