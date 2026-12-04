import type { CourseLesson, Level } from './course.js';

// Regras do catálogo importado do YouTube (ADR 0026). Funções puras, sem rede nem banco.

/** Playlist com menos aulas públicas que isto não vira curso. */
export const MIN_LESSONS = 5;
/** A política do YouTube limita a 30 dias a guarda de dados sem atualização (III.E.4). */
export const MAX_DATA_AGE_DAYS = 30;
/** Intervalo entre sincronizações automáticas: folga grande antes dos 30 dias. */
export const SYNC_INTERVAL_DAYS = 7;

export const CATEGORY_SLUGS = ['desenvolvimento', 'negocios', 'ti-e-software', 'dados', 'design', 'marketing', 'produtividade', 'financas'] as const;
export type CategorySlug = typeof CATEGORY_SLUGS[number];

export interface ChannelSource {
  /** Como achar o canal: id "UC...", nome de usuário antigo ou @handle. */
  ref: { id: string } | { username: string } | { handle: string };
  /** Categoria quando o título da playlist não indicar outra. */
  category: CategorySlug;
  /**
   * Canal de conteúdo misto (dicas, notícias, vídeos soltos): só entram playlists cujo título tenha
   * uma destas palavras. Sem a lista, toda playlist candidata do canal entra.
   */
  titleIncludes?: readonly string[];
}

export interface Channel {
  channelId: string;
  title: string;
  url: string;
}

export interface Playlist {
  playlistId: string;
  title: string;
  description: string;
  publishedAt: string | null;
  thumbnailUrl: string | null;
  itemCount: number;
}

export type Lesson = CourseLesson;

/** Curso pronto para gravar, montado a partir de uma playlist. */
export interface ImportedCourse {
  playlistId: string;
  name: string;
  headline: string;
  description: string;
  releaseDate: string | null;
  imageUrl: string | null;
  level: Level;
  category: CategorySlug;
  instructor: string;
  /** Minutos, somando as aulas. */
  duration: number | null;
  lessons: Lesson[];
}

const normalize = (text: string) => ` ${text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ')} `;

// Da mais específica para a mais geral: a primeira que casar com o título define a categoria.
// Palavras com espaço em volta para não casar no meio de outra ("ui" em "construir").
const CATEGORY_RULES: [CategorySlug, string[]][] = [
  ['dados', ['sql', 'mysql', 'postgresql', 'postgres', 'mongodb', 'banco de dados', 'bancos de dados', 'excel', 'power bi', 'planilha', 'planilhas', 'ciencia de dados', 'analise de dados', 'data science', 'pandas', 'estatistica', 'machine learning', 'aprendizado de maquina', 'big data']],
  ['design', ['design', 'figma', 'ux', 'ui', 'photoshop', 'illustrator', 'blender', 'canva', 'inkscape', 'gimp']],
  ['marketing', ['marketing', 'seo', 'trafego pago', 'anuncios', 'redes sociais', 'copywriting', 'instagram', 'marketplace', 'marketplaces', 'loja virtual', 'e commerce', 'ecommerce']],
  ['financas', ['financas', 'financeiro', 'financeira', 'investimento', 'investimentos', 'contabilidade', 'bolsa de valores', 'tesouro direto']],
  ['negocios', ['empreendedorismo', 'empreender', 'negocios', 'administracao', 'gestao de projetos', 'lideranca', 'vendas', 'scrum', 'agil']],
  ['produtividade', ['produtividade', 'gestao do tempo', 'organizacao pessoal', 'word', 'powerpoint', 'google docs', 'notion']],
  ['ti-e-software', ['redes', 'rede de computadores', 'linux', 'windows server', 'docker', 'kubernetes', 'devops', 'cloud', 'aws', 'azure', 'seguranca', 'ciberseguranca', 'hacking', 'pentest', 'infraestrutura', 'servidor', 'sistemas operacionais', 'git', 'github', 'hardware', 'arduino', 'eletronica', 'shell', 'bash']]
];

const LEVEL_RULES: [Level, string[]][] = [
  ['avancado', ['avancado', 'avancada', 'advanced']],
  ['intermediario', ['intermediario', 'intermediaria']],
  ['iniciante', ['iniciante', 'iniciantes', 'basico', 'basica', 'do zero', 'introducao', 'fundamentos', 'primeiros passos', 'para leigos', 'logica de programacao']]
];

const matches = (text: string, words: string[]) => words.some(word => text.includes(` ${word} `));

export function classifyCategory(title: string, fallback: CategorySlug): CategorySlug {
  const text = normalize(title);
  return CATEGORY_RULES.find(([, words]) => matches(text, words))?.[0] ?? fallback;
}

export function classifyLevel(title: string): Level {
  const text = normalize(title);
  return LEVEL_RULES.find(([, words]) => matches(text, words))?.[0] ?? 'todos';
}

// Conteúdo que não é curso: transmissões, podcasts, vídeos curtos e listas de reprodução genéricas.
const NOT_A_COURSE = ['live', 'lives', 'ao vivo', 'podcast', 'podcasts', 'shorts', 'short', 'cortes', 'videos curtos', 'uploads', 'favoritos', 'react ao vivo'];

/**
 * Candidata a curso antes de buscar as aulas: título útil, quantidade mínima de vídeos e, no canal
 * de conteúdo misto, uma das palavras exigidas no título. Filtrar aqui poupa a cota da API.
 */
export function isCourseCandidate(playlist: Playlist, titleIncludes?: readonly string[]): boolean {
  const title = normalize(playlist.title);
  const required = titleIncludes?.map(word => normalize(word).trim()).filter(Boolean) ?? [];
  return playlist.itemCount >= MIN_LESSONS
    && playlist.title.trim().length > 0
    && !matches(title, NOT_A_COURSE)
    && (required.length === 0 || matches(title, required));
}

/** "PT1H2M3S" (ISO 8601 do YouTube) em segundos; null se não reconhecer. */
export function parseIsoDuration(value: string | null | undefined): number | null {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value ?? '');
  if (!match || value === 'P' || value === 'PT') {
    return null;
  }
  const [, days, hours, minutes, seconds] = match.map(part => Number(part ?? 0));
  return days! * 86400 + hours! * 3600 + minutes! * 60 + seconds!;
}

/** Aceita só miniaturas HTTPS do próprio YouTube; a CSP do site libera apenas esse domínio. */
export function safeThumbnail(url: string | null | undefined): string | null {
  try {
    const parsed = new URL(url ?? '');
    return parsed.protocol === 'https:' && parsed.hostname === 'i.ytimg.com' && parsed.href.length <= 300 ? parsed.href : null;
  } catch {
    return null;
  }
}

const cut = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 3).trimEnd()}...`);

/** Monta o curso a partir da playlist e das aulas públicas; null se sobrarem poucas aulas. */
export function toImportedCourse(channel: Channel, playlist: Playlist, lessons: Lesson[], fallback: CategorySlug): ImportedCourse | null {
  if (lessons.length < MIN_LESSONS) {
    return null;
  }
  const description = playlist.description.trim();
  const firstLine = description.split(/\r?\n/).find(line => line.trim())?.trim();
  const seconds = lessons.every(lesson => lesson.duration === null)
    ? null
    : lessons.reduce((total, lesson) => total + (lesson.duration ?? 0), 0);
  return {
    playlistId: playlist.playlistId,
    name: cut(playlist.title.trim(), 120),
    headline: cut(firstLine ?? `Aulas gratuitas do canal ${channel.title}.`, 160),
    description: cut(description || `Playlist completa do canal ${channel.title} no YouTube, com ${lessons.length} aulas.`, 2000),
    releaseDate: playlist.publishedAt?.slice(0, 10) ?? null,
    imageUrl: safeThumbnail(playlist.thumbnailUrl),
    level: classifyLevel(playlist.title),
    category: classifyCategory(playlist.title, fallback),
    instructor: cut(channel.title.trim(), 100),
    duration: seconds === null ? null : Math.max(1, Math.round(seconds / 60)),
    lessons
  };
}
