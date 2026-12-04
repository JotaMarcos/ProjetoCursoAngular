import { describe, expect, test, vi } from 'vitest';

import { CatalogSyncService, YoutubeQuotaError } from '../../src/modules/courses/application/catalog-sync-service.js';
import type { CatalogRepository, YoutubeCatalog } from '../../src/modules/courses/application/ports.js';
import {
  classifyCategory,
  classifyLevel,
  isCourseCandidate,
  parseIsoDuration,
  safeThumbnail,
  toImportedCourse,
  type Channel,
  type ChannelSource,
  type ImportedCourse,
  type Lesson,
  type Playlist
} from '../../src/modules/courses/domain/youtube.js';
import { YoutubeDataApi } from '../../src/modules/courses/infrastructure/youtube-data-api.js';

const channel: Channel = { channelId: 'UCjF0OccBT05WxsJb2zNkL4g', title: 'DevDojo', url: 'https://www.youtube.com/@devdojo' };
const playlist = (id: string, title: string, itemCount = 10): Playlist => ({
  playlistId: id, title, description: '', publishedAt: '2020-05-01T10:00:00Z', thumbnailUrl: 'https://i.ytimg.com/vi/x/hqdefault.jpg', itemCount
});
const lessons = (count: number): Lesson[] =>
  Array.from({ length: count }, (_, position) => ({ position, videoId: `video${String(position).padStart(6, '0')}`, title: `Aula ${position + 1}`, duration: 600 }));

describe('regras do catálogo do YouTube', () => {
  test.each([
    ['Curso de SQL do zero', 'dados'],
    ['Excel Básico', 'dados'],
    ['Figma para iniciantes', 'design'],
    ['Docker e Kubernetes', 'ti-e-software'],
    ['Marketing nas redes sociais', 'marketing'],
    ['Como vender no Instagram do zero: guia completo para pequenos negócios | Sebrae 2027', 'marketing'],
    ['Manual completo para começar a vender em marketplaces', 'marketing'],
    ['Gestão financeira do zero: como organizar as finanças do seu negócio', 'financas'],
    ['Investimentos para iniciantes', 'financas'],
    ['Java Spring Boot', 'desenvolvimento'],
    ['Construindo uma API', 'desenvolvimento']
  ] as const)('"%s" vai para %s', (title, expected) => {
    expect(classifyCategory(title, 'desenvolvimento')).toBe(expected);
  });

  test.each([
    ['Python para Iniciantes', 'iniciante'],
    ['Lógica de Programação', 'iniciante'],
    ['Java Avançado', 'avancado'],
    ['Angular', 'todos']
  ] as const)('nível de "%s" é %s', (title, expected) => {
    expect(classifyLevel(title)).toBe(expected);
  });

  test('lives, podcasts, shorts e playlists curtas não viram curso', () => {
    expect(isCourseCandidate(playlist('a', 'Curso de Java'))).toBe(true);
    expect(isCourseCandidate(playlist('b', 'Lives de sexta'))).toBe(false);
    expect(isCourseCandidate(playlist('c', 'Podcast DevDojo'))).toBe(false);
    expect(isCourseCandidate(playlist('d', 'Shorts'))).toBe(false);
    expect(isCourseCandidate(playlist('e', 'Curso de Go', 3))).toBe(false);
  });

  test('canal de conteúdo misto: só playlists com a palavra exigida no título', () => {
    const onlyCourses = ['curso', 'nível avançado'];
    expect(isCourseCandidate(playlist('a', 'Curso Básico de Power BI'), onlyCourses)).toBe(true);
    expect(isCourseCandidate(playlist('b', '[Excel] Nível Avançado'), onlyCourses)).toBe(true);
    expect(isCourseCandidate(playlist('c', 'Dicas rápidas de Excel'), onlyCourses)).toBe(false);
    expect(isCourseCandidate(playlist('d', 'Percurso do mês'), onlyCourses)).toBe(false);
    expect(isCourseCandidate(playlist('e', 'Curso ao vivo'), onlyCourses)).toBe(false);
    expect(isCourseCandidate(playlist('f', 'Dicas rápidas de Excel'), [])).toBe(true);
    expect(isCourseCandidate(playlist('g', '🪄 Minicurso Gratuito de Power BI'), ['minicurso'])).toBe(true);
  });

  test.each([
    ['PT1H2M3S', 3723],
    ['PT45S', 45],
    ['P1DT1M', 86460],
    ['P0D', 0],
    ['PT', null],
    ['bobagem', null],
    [null, null]
  ])('duração %s = %s segundos', (value, expected) => {
    expect(parseIsoDuration(value)).toBe(expected);
  });

  test('miniatura só do i.ytimg.com por HTTPS', () => {
    expect(safeThumbnail('https://i.ytimg.com/vi/abc/hqdefault.jpg')).toBe('https://i.ytimg.com/vi/abc/hqdefault.jpg');
    expect(safeThumbnail('http://i.ytimg.com/vi/abc/hqdefault.jpg')).toBeNull();
    expect(safeThumbnail('https://exemplo.com/x.jpg')).toBeNull();
    expect(safeThumbnail(null)).toBeNull();
  });

  test('o curso credita o canal, soma a duração e é gratuito por construção', () => {
    const course = toImportedCourse(channel, { ...playlist('PL1', 'Java Avançado'), description: 'Primeira linha.\nResto.' }, lessons(6), 'desenvolvimento')!;
    expect(course).toMatchObject({
      playlistId: 'PL1', name: 'Java Avançado', headline: 'Primeira linha.', instructor: 'DevDojo',
      level: 'avancado', category: 'desenvolvimento', duration: 60, releaseDate: '2020-05-01'
    });
    expect(toImportedCourse(channel, playlist('PL2', 'Curto'), lessons(4), 'desenvolvimento')).toBeNull();
  });
});

class FakeYoutube implements YoutubeCatalog {
  playlistsByChannel = new Map<string, Playlist[] | Error>();
  lessonsByPlaylist = new Map<string, Lesson[]>();
  async findChannel(ref: ChannelSource['ref']) {
    return 'id' in ref ? { ...channel, channelId: ref.id } : null;
  }
  async playlists(channelId: string) {
    const result = this.playlistsByChannel.get(channelId) ?? [];
    if (result instanceof Error) throw result;
    return result;
  }
  async lessons(playlistId: string) {
    return this.lessonsByPlaylist.get(playlistId) ?? [];
  }
}

class FakeCatalog implements CatalogRepository {
  courses = new Map<string, { channelId: number; course: ImportedCourse; available: boolean }>();
  channels = new Map<string, number>();
  synced: Date | null = null;
  async saveChannel(found: Channel) {
    if (!this.channels.has(found.channelId)) this.channels.set(found.channelId, this.channels.size + 1);
    return this.channels.get(found.channelId)!;
  }
  async saveCourse(channelId: number, course: ImportedCourse) {
    const existed = this.courses.has(course.playlistId);
    this.courses.set(course.playlistId, { channelId, course, available: true });
    return existed ? 'updated' as const : 'created' as const;
  }
  async retireMissing(channelId: number, kept: string[]) {
    let retired = 0;
    for (const entry of this.courses.values()) {
      if (entry.channelId === channelId && entry.available && !kept.includes(entry.course.playlistId)) {
        entry.available = false;
        retired++;
      }
    }
    return retired;
  }
  async markChannelSynced() { this.synced = new Date('2026-12-04T12:00:00Z'); }
  async lastSync() { return this.synced; }
}

const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const sources: ChannelSource[] = [
  { ref: { id: 'UCaaaaaaaaaaaaaaaaaaaaaa' }, category: 'desenvolvimento' },
  { ref: { id: 'UCbbbbbbbbbbbbbbbbbbbbbb' }, category: 'dados' }
];

describe('CatalogSyncService', () => {
  const setup = () => {
    const youtube = new FakeYoutube();
    const catalog = new FakeCatalog();
    youtube.playlistsByChannel.set('UCaaaaaaaaaaaaaaaaaaaaaa', [playlist('PL-java', 'Java do zero'), playlist('PL-live', 'Lives')]);
    youtube.playlistsByChannel.set('UCbbbbbbbbbbbbbbbbbbbbbb', [playlist('PL-excel', 'Planilhas')]);
    youtube.lessonsByPlaylist.set('PL-java', lessons(8));
    youtube.lessonsByPlaylist.set('PL-excel', lessons(5));
    const service = new CatalogSyncService(youtube, catalog, logger, () => new Date('2026-12-06T12:00:00Z'));
    return { youtube, catalog, service };
  };

  test('importa as playlists que viram curso e usa a categoria do canal como padrão', async () => {
    const { catalog, service } = setup();
    expect(await service.run(sources)).toMatchObject({ channels: 2, created: 2, skipped: 1, retired: 0 });
    expect(catalog.courses.get('PL-excel')!.course.category).toBe('dados');
  });

  test('playlist apagada ou com poucas aulas públicas sai do catálogo na rodada seguinte', async () => {
    const { youtube, catalog, service } = setup();
    await service.run(sources);
    youtube.playlistsByChannel.set('UCaaaaaaaaaaaaaaaaaaaaaa', [playlist('PL-live', 'Lives')]);
    youtube.lessonsByPlaylist.set('PL-excel', lessons(2));
    expect(await service.run(sources)).toMatchObject({ retired: 2, created: 0 });
    expect([...catalog.courses.values()].every(entry => !entry.available)).toBe(true);
  });

  test('canal que volta sem nenhuma playlist não retira nada (falha provável; vale a regra dos 30 dias)', async () => {
    const { youtube, catalog, service } = setup();
    await service.run(sources);
    youtube.playlistsByChannel.set('UCaaaaaaaaaaaaaaaaaaaaaa', []);
    expect(await service.run(sources)).toMatchObject({ failedChannels: 1, retired: 0 });
    expect(catalog.courses.get('PL-java')!.available).toBe(true);
  });

  test('canal que falha não retira nada; os outros seguem', async () => {
    const { youtube, catalog, service } = setup();
    await service.run(sources);
    youtube.playlistsByChannel.set('UCaaaaaaaaaaaaaaaaaaaaaa', new Error('rede'));
    expect(await service.run(sources)).toMatchObject({ channels: 1, failedChannels: 1, retired: 0 });
    expect(catalog.courses.get('PL-java')!.available).toBe(true);
  });

  test('canal de conteúdo misto: playlist sem a palavra exigida nem busca as aulas', async () => {
    const { youtube, catalog, service } = setup();
    const lessonsSpy = vi.spyOn(youtube, 'lessons');
    const mixed: ChannelSource[] = [{ ...sources[0]!, titleIncludes: ['curso'] }];
    expect(await service.run(mixed)).toMatchObject({ created: 0, skipped: 2 });
    expect(lessonsSpy).not.toHaveBeenCalled();
    expect(catalog.courses.size).toBe(0);
  });

  test('cota esgotada interrompe a rodada', async () => {
    const { youtube, service } = setup();
    youtube.playlistsByChannel.set('UCaaaaaaaaaaaaaaaaaaaaaa', new YoutubeQuotaError());
    expect(await service.run(sources)).toMatchObject({ channels: 0, failedChannels: 1 });
  });

  test('runIfDue respeita o intervalo de 7 dias', async () => {
    const { catalog, service } = setup();
    catalog.synced = new Date('2026-12-04T12:00:00Z');
    expect(await service.runIfDue(sources)).toBeNull();
    catalog.synced = new Date('2026-11-20T12:00:00Z');
    expect(await service.runIfDue(sources)).not.toBeNull();
  });
});

describe('YoutubeDataApi', () => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  test('aulas: só vídeos públicos e incorporáveis, sem repetição, com duração', async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const path = String(url);
      if (path.includes('/playlistItems')) {
        return json({ items: [
          { snippet: { title: 'Aula 1' }, contentDetails: { videoId: 'aaaaaaaaaaa' }, status: { privacyStatus: 'public' } },
          { snippet: { title: 'Private video' }, contentDetails: { videoId: 'bbbbbbbbbbb' }, status: { privacyStatus: 'private' } },
          { snippet: { title: 'Sem incorporação' }, contentDetails: { videoId: 'ccccccccccc' }, status: { privacyStatus: 'public' } },
          { snippet: { title: 'Aula 1 de novo' }, contentDetails: { videoId: 'aaaaaaaaaaa' }, status: { privacyStatus: 'public' } }
        ] });
      }
      return json({ items: [
        { id: 'aaaaaaaaaaa', contentDetails: { duration: 'PT10M' }, status: { privacyStatus: 'public', embeddable: true } },
        { id: 'ccccccccccc', contentDetails: { duration: 'PT5M' }, status: { privacyStatus: 'public', embeddable: false } }
      ] });
    });
    const api = new YoutubeDataApi({ apiKey: 'chave-de-teste-1234567890', fetchImpl: fetchImpl as typeof fetch });
    expect(await api.lessons('PL1')).toEqual([{ position: 0, videoId: 'aaaaaaaaaaa', title: 'Aula 1', duration: 600 }]);
  });

  test('cota esgotada vira YoutubeQuotaError; outro erro não expõe a chave', async () => {
    const quota = new YoutubeDataApi({ apiKey: 'chave-de-teste-1234567890', fetchImpl: (async () => json({ error: { errors: [{ reason: 'quotaExceeded' }] } }, 403)) as typeof fetch });
    await expect(quota.playlists('UC1')).rejects.toBeInstanceOf(YoutubeQuotaError);
    const denied = new YoutubeDataApi({ apiKey: 'chave-de-teste-1234567890', fetchImpl: (async () => json({ error: { errors: [{ reason: 'keyInvalid' }] } }, 400)) as typeof fetch });
    await expect(denied.playlists('UC1')).rejects.toThrow(/400 em playlists \(keyInvalid\)/);
    await expect(denied.playlists('UC1')).rejects.not.toThrow(/chave-de-teste/);
  });

  test('404 nas playlists do canal é erro (não lista vazia); 404 numa playlist é "sumiu"', async () => {
    const api = new YoutubeDataApi({ apiKey: 'chave-de-teste-1234567890', fetchImpl: (async () => json({ error: { errors: [{ reason: 'channelNotFound' }] } }, 404)) as typeof fetch });
    await expect(api.playlists('UC1')).rejects.toThrow(/404 em playlists/);
    await expect(api.lessons('PL1')).resolves.toEqual([]);
  });

  test('a chave vai no cabeçalho, nunca na URL', async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => json({ items: [] }));
    await new YoutubeDataApi({ apiKey: 'chave-de-teste-1234567890', fetchImpl: fetchImpl as unknown as typeof fetch }).findChannel({ id: 'UC1' });
    expect(String(fetchImpl.mock.calls[0]![0])).not.toContain('chave-de-teste');
    expect((fetchImpl.mock.calls[0]![1]!.headers as Record<string, string>)['X-Goog-Api-Key']).toBe('chave-de-teste-1234567890');
  });

  test('canal pelo @handle, com o endereço público do canal', async () => {
    const fetchImpl = vi.fn(async (_url: string | URL | Request) => json({ items: [{ id: 'UCjF0OccBT05WxsJb2zNkL4g', snippet: { title: 'DevDojo', customUrl: '@devdojo' } }] }));
    const api = new YoutubeDataApi({ apiKey: 'chave-de-teste-1234567890', fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(await api.findChannel({ handle: '@devdojo' })).toEqual(channel);
    expect(String(fetchImpl.mock.calls[0]![0])).toContain('forHandle=%40devdojo');
  });
});
