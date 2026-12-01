import { Router } from 'express';

import { parse } from '../../../shared/http/validation.js';
import { idParamSchema } from '../../courses/http/course-schemas.js';
import type { UserService } from '../application/user-service.js';
import { permissions } from '../domain/user.js';
import { newUserSchema, userUpdateSchema } from './auth-schemas.js';
import { actorOf, requireUser } from './session.js';

/** Gestão de usuários: somente administradores. */
export function userRoutes(users: UserService): Router {
  const router = Router();
  router.use(requireUser(permissions.manageUsers));

  router.get('/', async (_request, response) => {
    response.json(await users.list());
  });

  router.post('/', async (request, response) => {
    const created = await users.create(parse(newUserSchema, request.body), actorOf(request, response));
    response.status(201).location(`${request.baseUrl}/${created.id}`).json(created);
  });

  router.patch('/:id', async (request, response) => {
    const id = parse(idParamSchema, request.params.id);
    response.json(await users.update(id, parse(userUpdateSchema, request.body), actorOf(request, response)));
  });

  return router;
}
