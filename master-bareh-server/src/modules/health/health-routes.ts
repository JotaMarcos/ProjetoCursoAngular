import { Router } from 'express';
import { sql, type QueryExecutorProvider } from 'kysely';

/** live: o processo responde. ready: o banco também; usado pelo healthcheck do container. */
export function healthRoutes(db: QueryExecutorProvider): Router {
  const router = Router();

  router.get('/live', (_request, response) => {
    response.json({ status: 'ok' });
  });

  router.get('/ready', async (request, response) => {
    try {
      await sql`SELECT 1`.execute(db);
      response.json({ status: 'ok' });
    } catch (error) {
      request.log.warn({ err: error }, 'Banco indisponível no readiness check');
      response.status(503).set('Retry-After', '5').json({ status: 'unavailable' });
    }
  });

  return router;
}
