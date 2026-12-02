// Busca automática de imagem para um curso usando a API pública da Wikipedia (sem chave).
// Política da Wikimedia: identificar o cliente no User-Agent e evitar rajadas de requisições.
import type { Logger } from '../../../shared/logger.js';
import { DEFAULT_COURSE_IMAGE } from '../domain/course.js';
import type { ImageFinder } from '../application/ports.js';

const USER_AGENT = 'master-bareh-server/2.0 (https://github.com/JotaMarcos/master-bareh)';
const WIKIS = ['pt', 'en'] as const;
// Orçamento total da busca (ADR 0017): somado ao INSERT, o cadastro responde em menos de 3 s.
// Esgotado o tempo, o curso recebe a imagem padrão; o cadastro nunca falha por causa dela.
const TIMEOUT_MS = 2000;
const CACHE_LIMIT = 500;
// Desambiguações aceitas: "Python (programming language)" sim, "Python (gênero)" não.
const TECH_QUALIFIER = /software|program|framework|language|linguagem|biblioteca|library|computa|database|banco de dados|operating system|sistema operacional/;
const ALLOWED_IMAGE_HOSTS = ['upload.wikimedia.org', 'thumb.wikimedia.org'];

const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const words = (text: string) => normalize(text).split(/[^a-z0-9.+#]+/).filter(Boolean);

// Palavras comuns em nomes de curso que não são o assunto: sem isso, "Introdução ao Python"
// casaria com o artigo "Introdução" e "Curso de Java" com o artigo "Curso".
const GENERIC_WORDS = new Set(words(
  'a o e as os ao aos de do da dos das em no na com para por um uma ' +
  'curso cursos introducao intro fundamentos basico basicos avancado avancada intermediario ' +
  'iniciante iniciantes completo completa pratico pratica essencial essenciais guia aprenda aprendendo ' +
  'modulo parte nivel zero bootcamp workshop treinamento masterclass formacao teste test'
));

const isGeneric = (word: string) => GENERIC_WORDS.has(words(word)[0] ?? '');
const withoutGenericWords = (text: string) => text.split(/\s+/).filter(word => word && !isGeneric(word)).join(' ');

/** "Angular: Signals" -> ["Angular Signals", "Angular"]; "Introdução ao Python" -> ["Python"]. */
export function buildQueries(courseName: string): string[] {
  // \u2013: separador "en dash" comum em títulos de curso.
  const full = withoutGenericWords(courseName.replace(/[:|\-\u2013]+/g, ' '));
  const main = withoutGenericWords(courseName.split(/[:|\-\u2013]/)[0] ?? '');
  const firstWord = main.split(' ')[0] ?? '';
  return [...new Set([full, main, firstWord].filter(Boolean))];
}

const containsSequence = (haystack: string[], needle: string[]) => needle.length > 0 &&
  haystack.some((_, i) => needle.every((word, j) => haystack[i + j] === word));

/**
 * Pontua o quanto o artigo é "o assunto" do curso: 0 = descartar, 1 = relevante, 2 = relevante e de tecnologia.
 * O título (sem o parêntese) precisa aparecer inteiro no nome do curso: "Spring Boot" está em "Java Spring Boot",
 * mas "Monty Python" não está em "Python para Iniciantes".
 */
export function relevanceScore(pageTitle: string, query: string): number {
  const match = pageTitle.match(/^(.*?)\s*\((.+)\)$/);
  const base = match?.[1] ?? pageTitle;
  const qualifier = match?.[2] ? normalize(match[2]) : null;

  if (!containsSequence(words(query), words(base)) || words(base).every(word => GENERIC_WORDS.has(word))) {
    return 0;
  }
  if (qualifier) {
    return TECH_QUALIFIER.test(qualifier) ? 2 : 0;
  }
  return 1;
}

/** Aceita só HTTPS da Wikimedia e remove parâmetros (rastreio). */
export function sanitizeImageUrl(source: string): string | null {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || !ALLOWED_IMAGE_HOSTS.includes(url.hostname)) {
      return null;
    }
    url.search = '';
    return url.toString();
  } catch {
    return null;
  }
}

interface WikiPage {
  index: number;
  title: string;
  thumbnail?: { source?: string };
}

interface Candidate {
  url: string;
  score: number;
}

export interface WikipediaImageFinderOptions {
  logger: Pick<Logger, 'warn'>;
  fetchImpl?: typeof fetch;
}

export class WikipediaImageFinder implements ImageFinder {
  private readonly cache = new Map<string, string>();
  private readonly fetchImpl: typeof fetch;
  private readonly logger: Pick<Logger, 'warn'>;

  constructor({ logger, fetchImpl = fetch }: WikipediaImageFinderOptions) {
    this.logger = logger;
    this.fetchImpl = fetchImpl;
  }

  async findFor(courseName: string): Promise<string> {
    const key = normalize(courseName).trim();
    const cached = this.cache.get(key);
    if (cached) {
      return cached;
    }

    const signal = AbortSignal.timeout(TIMEOUT_MS);
    let image: string | null = null;

    try {
      // Consultas em sequência (não em paralelo) para não gerar rajadas na API.
      // Para cada termo compara pt e en e fica com o melhor; só tenta o próximo termo se nada servir.
      for (const query of buildQueries(courseName)) {
        let best: Candidate | null = null;
        for (const wiki of WIKIS) {
          const found = await this.searchWiki(wiki, query, signal);
          if (found && found.score > (best?.score ?? 0)) {
            best = found;
          }
        }
        if (best) {
          image = best.url;
          break;
        }
      }
    } catch (error) {
      this.logger.warn({ err: error, courseName }, 'Busca de imagem falhou; usando a imagem padrão');
      return DEFAULT_COURSE_IMAGE; // falha temporária: não guarda no cache
    }

    const result = image ?? DEFAULT_COURSE_IMAGE;
    this.remember(key, result);
    return result;
  }

  // Cache limitado: nomes novos não fazem a memória crescer sem fim.
  private remember(key: string, value: string): void {
    if (this.cache.size >= CACHE_LIMIT) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) {
        this.cache.delete(oldest);
      }
    }
    this.cache.set(key, value);
  }

  private async searchWiki(wiki: string, query: string, signal: AbortSignal): Promise<Candidate | null> {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      generator: 'search',
      gsrsearch: query,
      gsrlimit: '10',
      prop: 'pageimages',
      piprop: 'thumbnail',
      pithumbsize: '200'
    });

    const response = await this.fetchImpl(`https://${wiki}.wikipedia.org/w/api.php?${params}`, {
      headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT },
      signal
    });
    if (!response.ok) {
      throw new Error(`Wikipedia respondeu ${response.status}`);
    }

    const data = (await response.json()) as { query?: { pages?: Record<string, WikiPage> } };
    const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => a.index - b.index);

    let best: Candidate | null = null;
    for (const page of pages) {
      const url = page.thumbnail?.source ? sanitizeImageUrl(page.thumbnail.source) : null;
      const score = url ? relevanceScore(page.title, query) : 0;
      if (url && score > (best?.score ?? 0)) {
        best = { url, score };
      }
    }
    return best;
  }
}

/** Usado com IMAGE_SEARCH=off (máquina sem internet). */
export class DefaultImageFinder implements ImageFinder {
  async findFor(): Promise<string> {
    return DEFAULT_COURSE_IMAGE;
  }
}
