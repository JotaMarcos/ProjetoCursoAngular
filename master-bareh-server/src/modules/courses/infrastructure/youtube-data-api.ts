// Adaptador da YouTube Data API v3 (ADR 0026). Só leitura de dados públicos, com chave de API.
// Custo: 1 unidade de cota por página de 50 itens em channels, playlists, playlistItems e videos.
import { YoutubeQuotaError } from '../application/catalog-sync-service.js';
import type { YoutubeCatalog } from '../application/ports.js';
import { parseIsoDuration, type Channel, type ChannelSource, type Lesson, type Playlist } from '../domain/youtube.js';

const BASE_URL = 'https://www.googleapis.com/youtube/v3';
// Roda em segundo plano, fora de uma requisição: o limite de 3 s (ADR 0017) não se aplica.
const TIMEOUT_MS = 10_000;
const PAGE_SIZE = 50;
// Uma playlist muito longa não consome a cota do dia sozinha.
const MAX_PAGES = 20;

interface Thumbnails {
  high?: { url?: string };
  medium?: { url?: string };
  default?: { url?: string };
}

interface ApiPage<T> {
  items?: T[];
  nextPageToken?: string;
}

interface ApiChannel {
  id: string;
  snippet?: { title?: string; customUrl?: string };
}

interface ApiPlaylist {
  id: string;
  snippet?: { title?: string; description?: string; publishedAt?: string; thumbnails?: Thumbnails };
  status?: { privacyStatus?: string };
  contentDetails?: { itemCount?: number };
}

interface ApiPlaylistItem {
  snippet?: { title?: string; position?: number };
  contentDetails?: { videoId?: string };
  status?: { privacyStatus?: string };
}

interface ApiVideo {
  id: string;
  contentDetails?: { duration?: string };
  status?: { privacyStatus?: string; embeddable?: boolean };
}

export interface YoutubeDataApiOptions {
  apiKey: string;
  fetchImpl?: typeof fetch;
}

const thumbnailOf = (thumbnails: Thumbnails | undefined) =>
  thumbnails?.high?.url ?? thumbnails?.medium?.url ?? thumbnails?.default?.url ?? null;

export class YoutubeDataApi implements YoutubeCatalog {
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;

  constructor({ apiKey, fetchImpl = fetch }: YoutubeDataApiOptions) {
    this.apiKey = apiKey;
    this.fetchImpl = fetchImpl;
  }

  async findChannel(ref: ChannelSource['ref']): Promise<Channel | null> {
    const filter: Record<string, string> = 'id' in ref ? { id: ref.id } : 'username' in ref ? { forUsername: ref.username } : { forHandle: ref.handle };
    const page = await this.get<ApiChannel>('channels', { part: 'snippet', ...filter });
    const found = page.items?.[0];
    if (!found?.snippet?.title) {
      return null;
    }
    const handle = found.snippet.customUrl?.startsWith('@') ? found.snippet.customUrl : null;
    return {
      channelId: found.id,
      title: found.snippet.title,
      url: handle ? `https://www.youtube.com/${handle}` : `https://www.youtube.com/channel/${found.id}`
    };
  }

  async playlists(channelId: string): Promise<Playlist[]> {
    const items = await this.all<ApiPlaylist>('playlists', { part: 'snippet,status,contentDetails', channelId });
    return items
      .filter(item => item.status?.privacyStatus === 'public')
      .map(item => ({
        playlistId: item.id,
        title: item.snippet?.title ?? '',
        description: item.snippet?.description ?? '',
        publishedAt: item.snippet?.publishedAt ?? null,
        thumbnailUrl: thumbnailOf(item.snippet?.thumbnails),
        itemCount: item.contentDetails?.itemCount ?? 0
      }));
  }

  async lessons(playlistId: string): Promise<Lesson[]> {
    // Playlist que sumiu responde 404: sem aulas, o curso cai pelo mínimo de aulas.
    const items = await this.all<ApiPlaylistItem>('playlistItems', { part: 'snippet,contentDetails,status', playlistId }, true);
    const listed = items.filter(item => item.contentDetails?.videoId && item.status?.privacyStatus === 'public');

    // Vídeo público na playlist ainda pode ter a incorporação desligada pelo autor.
    const videos = new Map<string, ApiVideo>();
    const ids = [...new Set(listed.map(item => item.contentDetails!.videoId!))];
    for (let start = 0; start < ids.length; start += PAGE_SIZE) {
      const page = await this.get<ApiVideo>('videos', { part: 'contentDetails,status', id: ids.slice(start, start + PAGE_SIZE).join(',') });
      for (const video of page.items ?? []) {
        videos.set(video.id, video);
      }
    }

    const seen = new Set<string>();
    const lessons: Lesson[] = [];
    for (const item of listed) {
      const videoId = item.contentDetails!.videoId!;
      const video = videos.get(videoId);
      if (seen.has(videoId) || !video || video.status?.privacyStatus !== 'public' || video.status.embeddable === false) {
        continue;
      }
      seen.add(videoId);
      lessons.push({
        position: lessons.length,
        videoId,
        title: (item.snippet?.title ?? '').trim().slice(0, 200) || `Aula ${lessons.length + 1}`,
        duration: parseIsoDuration(video.contentDetails?.duration)
      });
    }
    return lessons;
  }

  private async all<T>(resource: string, params: Record<string, string>, notFoundIsEmpty = false): Promise<T[]> {
    const items: T[] = [];
    let pageToken: string | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const result = await this.get<T>(resource, { ...params, maxResults: String(PAGE_SIZE), ...(pageToken ? { pageToken } : {}) }, notFoundIsEmpty);
      items.push(...(result.items ?? []));
      pageToken = result.nextPageToken;
      if (!pageToken) {
        break;
      }
    }
    return items;
  }

  /**
   * notFoundIsEmpty: só onde 404 significa "isto sumiu" (playlist). Em canais e listas de playlists,
   * 404 é erro: virar lista vazia retiraria todos os cursos do canal.
   */
  private async get<T>(resource: string, params: Record<string, string>, notFoundIsEmpty = false): Promise<ApiPage<T>> {
    // A chave vai no cabeçalho, não na URL, para não ficar em logs de proxies no caminho.
    const url = `${BASE_URL}/${resource}?${new URLSearchParams(params)}`;
    for (let attempt = 1; ; attempt++) {
      let response: Response;
      try {
        response = await this.fetchImpl(url, {
          headers: { Accept: 'application/json', 'X-Goog-Api-Key': this.apiKey },
          signal: AbortSignal.timeout(TIMEOUT_MS)
        });
      } catch (error) {
        if (attempt < 3) {
          await delay(attempt * 1000);
          continue;
        }
        throw new Error(`YouTube Data API indisponível (${resource})`, { cause: error });
      }
      if (response.ok) {
        return (await response.json()) as ApiPage<T>;
      }
      const body = (await response.json().catch(() => null)) as { error?: { errors?: { reason?: string }[] } } | null;
      const reason = body?.error?.errors?.[0]?.reason;
      if (response.status === 403 && (reason === 'quotaExceeded' || reason === 'rateLimitExceeded' || reason === 'dailyLimitExceeded')) {
        throw new YoutubeQuotaError();
      }
      if (response.status === 404 && notFoundIsEmpty) {
        return { items: [] };
      }
      if (response.status >= 500 && attempt < 3) {
        await delay(attempt * 1000);
        continue;
      }
      // A mensagem nunca leva a URL, que contém a chave.
      throw new Error(`YouTube Data API respondeu ${response.status} em ${resource}${reason ? ` (${reason})` : ''}`);
    }
  }
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
