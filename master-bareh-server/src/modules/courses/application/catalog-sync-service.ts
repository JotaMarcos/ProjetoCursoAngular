import type { Logger } from '../../../shared/logger.js';
import { isCourseCandidate, SYNC_INTERVAL_DAYS, toImportedCourse, type ChannelSource } from '../domain/youtube.js';
import type { CatalogRepository, YoutubeCatalog } from './ports.js';

export interface SyncReport {
  channels: number;
  failedChannels: number;
  created: number;
  updated: number;
  retired: number;
  skipped: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Sincroniza o catálogo com as playlists dos canais aprovados (ADR 0026).
 * Um canal que falha não retira nada: só uma leitura completa do canal pode dizer que uma playlist sumiu.
 * Cota esgotada interrompe a rodada inteira, pelo mesmo motivo.
 */
export class CatalogSyncService {
  private running = false;

  constructor(
    private readonly youtube: YoutubeCatalog,
    private readonly repository: CatalogRepository,
    private readonly logger: Pick<Logger, 'info' | 'warn' | 'error'>,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** Sincroniza se a última rodada tiver mais de SYNC_INTERVAL_DAYS; null se não era hora ou já estava rodando. */
  async runIfDue(channels: readonly ChannelSource[]): Promise<SyncReport | null> {
    const last = await this.repository.lastSync();
    if (last && this.now().getTime() - last.getTime() < SYNC_INTERVAL_DAYS * DAY_MS) {
      return null;
    }
    return this.run(channels);
  }

  async run(channels: readonly ChannelSource[]): Promise<SyncReport | null> {
    if (this.running) {
      return null;
    }
    this.running = true;
    const report: SyncReport = { channels: 0, failedChannels: 0, created: 0, updated: 0, retired: 0, skipped: 0 };
    try {
      for (const source of channels) {
        try {
          await this.syncChannel(source, report);
          report.channels++;
        } catch (error) {
          report.failedChannels++;
          this.logger.warn({ err: error, channel: source.ref }, 'Canal do YouTube não sincronizado; nada dele foi retirado');
          if (isQuotaError(error)) {
            this.logger.error('Cota diária da YouTube Data API esgotada; a sincronização continua na próxima rodada');
            break;
          }
        }
      }
      this.logger.info({ ...report }, 'Catálogo do YouTube sincronizado');
      return report;
    } finally {
      this.running = false;
    }
  }

  private async syncChannel(source: ChannelSource, report: SyncReport): Promise<void> {
    const channel = await this.youtube.findChannel(source.ref);
    if (!channel) {
      throw new Error('Canal não encontrado no YouTube');
    }
    const channelId = await this.repository.saveChannel(channel);
    const playlists = await this.youtube.playlists(channel.channelId);
    if (playlists.length === 0) {
      // Canal sem nenhuma playlist pública é mais provável falha do que decisão do autor: não retira
      // nada agora. Se for de verdade, os cursos saem pela regra dos 30 dias sem atualização.
      throw new Error('Canal sem playlists públicas na resposta do YouTube');
    }
    const kept: string[] = [];
    for (const playlist of playlists) {
      if (!isCourseCandidate(playlist, source.titleIncludes)) {
        report.skipped++;
        continue;
      }
      const course = toImportedCourse(channel, playlist, await this.youtube.lessons(playlist.playlistId), source.category);
      if (!course) {
        report.skipped++;
        continue;
      }
      kept.push(course.playlistId);
      report[await this.repository.saveCourse(channelId, course)]++;
    }
    report.retired += await this.repository.retireMissing(channelId, kept);
    await this.repository.markChannelSynced(channelId);
  }
}

export class YoutubeQuotaError extends Error {
  constructor() {
    super('Cota da YouTube Data API esgotada');
    this.name = 'YoutubeQuotaError';
  }
}

const isQuotaError = (error: unknown) => error instanceof YoutubeQuotaError;
