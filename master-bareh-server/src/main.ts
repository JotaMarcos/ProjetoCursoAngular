import { createApp } from './app.js';
import { loadApiEnv } from './config/env.js';
import { DefaultImageFinder, WikipediaImageFinder } from './modules/courses/infrastructure/wikipedia-image-finder.js';
import { createDatabase } from './shared/db/database.js';
import { createLogger } from './shared/logger.js';

const env = loadApiEnv();
const logger = createLogger(env.LOG_LEVEL);
const db = createDatabase(env);
const imageFinder = env.IMAGE_SEARCH === 'on' ? new WikipediaImageFinder({ logger }) : new DefaultImageFinder();

const server = createApp({ env, db, logger, imageFinder }).listen(env.PORT, env.HOST, () => {
  logger.info({ host: env.HOST, port: env.PORT }, 'API iniciada');
});

// Encerramento gracioso: termina as requisições em andamento e fecha o pool antes de sair.
function shutdown(signal: string): void {
  logger.info({ signal }, 'Encerrando a API');
  server.close(async () => {
    await db.destroy();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
