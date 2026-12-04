// Sincroniza agora o catálogo do YouTube (ADR 0026), sem esperar a rodada automática da API.
// Uso: node dist/cli/sync-youtube.js   (exige YOUTUBE_API_KEY e as variáveis do banco)
import { z } from 'zod';

import { loadDatabaseEnv, parseEnv } from '../config/env.js';
import { CatalogSyncService } from '../modules/courses/application/catalog-sync-service.js';
import { PgCatalogRepository } from '../modules/courses/infrastructure/pg-catalog-repository.js';
import { YOUTUBE_CHANNELS } from '../modules/courses/infrastructure/youtube-channels.js';
import { YoutubeDataApi } from '../modules/courses/infrastructure/youtube-data-api.js';
import { createDatabase } from '../shared/db/database.js';
import { createLogger } from '../shared/logger.js';

const logger = createLogger(process.env['LOG_LEVEL'] ?? 'info');
const db = createDatabase(loadDatabaseEnv(), 1, 60_000);

try {
  const { YOUTUBE_API_KEY } = parseEnv(z.object({ YOUTUBE_API_KEY: z.string().trim().min(20, 'defina YOUTUBE_API_KEY') }));
  const service = new CatalogSyncService(new YoutubeDataApi({ apiKey: YOUTUBE_API_KEY }), new PgCatalogRepository(db), logger);
  const report = await service.run(YOUTUBE_CHANNELS);
  if (report && report.failedChannels === report.channels + report.failedChannels) {
    process.exitCode = 1;
  }
} catch (error) {
  logger.error({ err: error }, 'Falha ao sincronizar o catálogo do YouTube');
  process.exitCode = 1;
} finally {
  await db.destroy();
}
