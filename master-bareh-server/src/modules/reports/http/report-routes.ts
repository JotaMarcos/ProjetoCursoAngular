import { Router, type RequestHandler } from 'express';
import { z } from 'zod';

import { parse } from '../../../shared/http/validation.js';
import type { ReportService } from '../application/report-service.js';
import { PERIODS } from '../domain/report.js';

const querySchema = z.object({
  days: z.coerce.number().pipe(z.union(PERIODS.map(period => z.literal(period)) as [z.ZodLiteral<7>, z.ZodLiteral<30>, z.ZodLiteral<90>])).default(30)
});

export interface ReportRouteDeps {
  service: ReportService;
  /** Só administradores; a composição raiz monta a regra (ADR 0012). */
  canView: RequestHandler;
}

export function reportRoutes({ service, canView }: ReportRouteDeps): Router {
  const router = Router();

  router.get('/admin', canView, async (request, response) => {
    const { days } = parse(querySchema, request.query);
    // Painel com números agregados: não fica em cache compartilhado.
    response.set('Cache-Control', 'no-store');
    response.json(await service.adminDashboard(days));
  });

  return router;
}
