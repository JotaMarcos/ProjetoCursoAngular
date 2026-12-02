import { z } from 'zod';

/** Id de caminho (`/:id`): inteiro positivo, usado por qualquer módulo. */
export const idParamSchema = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);
