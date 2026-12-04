import type { Kysely } from 'kysely';

import type { Database } from '../../../shared/db/schema.js';
import type { Logger } from '../../../shared/logger.js';
import { CatalogSyncService } from '../application/catalog-sync-service.js';
import { PgCatalogRepository } from './pg-catalog-repository.js';
import { YOUTUBE_CHANNELS } from './youtube-channels.js';
import { YoutubeDataApi } from './youtube-data-api.js';

const FIRST_CHECK_MS = 60_000;
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

/**
 * Sincronização automática dentro da API (ADR 0026): o plano gratuito do Render não tem tarefa
 * agendada. Confere a cada 6 horas e sincroniza quando a última rodada tem mais de 7 dias.
 * Roda em segundo plano; nunca atrasa uma resposta nem derruba a API.
 */
export function scheduleCatalogSync(db: Kysely<Database>, apiKey: string, logger: Logger): () => void {
  const service = new CatalogSyncService(new YoutubeDataApi({ apiKey }), new PgCatalogRepository(db), logger);
  const check = () => {
    service.runIfDue(YOUTUBE_CHANNELS).catch(error => logger.error({ err: error }, 'Falha na sincronização do catálogo do YouTube'));
  };
  const first = setTimeout(check, FIRST_CHECK_MS);
  const repeat = setInterval(check, CHECK_EVERY_MS);
  first.unref();
  repeat.unref();
  return () => {
    clearTimeout(first);
    clearInterval(repeat);
  };
}
