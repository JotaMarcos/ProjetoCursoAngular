import { describe, expect, test } from 'vitest';

import { DEFAULT_COURSE_IMAGE } from '../../src/modules/courses/domain/course.js';
import {
  buildQueries,
  relevanceScore,
  sanitizeImageUrl,
  WikipediaImageFinder
} from '../../src/modules/courses/infrastructure/wikipedia-image-finder.js';

interface FakePage { title: string; thumbnail?: { source: string } }

// Simula a API da Wikipedia: `results` mapeia "wiki|consulta" -> páginas retornadas.
function fakeFetch(results: Record<string, FakePage[]>, calls: string[] = []): typeof fetch {
  return (async (url: string) => {
    const parsed = new URL(url);
    const wiki = parsed.hostname.split('.')[0];
    const query = parsed.searchParams.get('gsrsearch');
    calls.push(`${wiki}|${query}`);
    const pages = results[`${wiki}|${query}`] ?? [];
    return {
      ok: true,
      json: async () => ({ query: { pages: Object.fromEntries(pages.map((page, index) => [index, { index, ...page }])) } })
    };
  }) as unknown as typeof fetch;
}

const silentLogger = { warn: () => undefined };
const finder = (fetchImpl: typeof fetch) => new WikipediaImageFinder({ logger: silentLogger, fetchImpl });
const thumb = (file: string) => ({ source: `https://upload.wikimedia.org/${file}?utm_source=x` });

describe('buildQueries', () => {
  test('usa nome completo, tecnologia principal e primeira palavra', () => {
    expect(buildQueries('Angular: Signals')).toEqual(['Angular Signals', 'Angular']);
    expect(buildQueries('Docker')).toEqual(['Docker']);
    expect(buildQueries('Java Spring Boot')).toEqual(['Java Spring Boot', 'Java']);
  });

  test('ignora palavras genéricas de nome de curso', () => {
    expect(buildQueries('Python para Iniciantes')).toEqual(['Python']);
    expect(buildQueries('Introdução ao Python')).toEqual(['Python']);
    expect(buildQueries('Curso Completo de Java: Fundamentos')).toEqual(['Java']);
    expect(buildQueries('Curso Completo')).toEqual([]);
  });
});

describe('relevanceScore', () => {
  test('descarta artigos que não são o assunto do curso', () => {
    expect(relevanceScore('Introdução', 'Introdução ao Python')).toBe(0);
    expect(relevanceScore('Orbital angular momentum of light', 'Angular Signals')).toBe(0);
    expect(relevanceScore('Angular momentum', 'Angular Signals')).toBe(0);
    expect(relevanceScore('Ember.js', 'Angular CLI')).toBe(0);
    expect(relevanceScore('Monty Python', 'Python')).toBe(0);
    expect(relevanceScore('Python (gênero)', 'Python')).toBe(0);
  });

  test('aceita o assunto e prioriza desambiguação de tecnologia', () => {
    expect(relevanceScore('Spring Boot', 'Java Spring Boot')).toBe(1);
    expect(relevanceScore('Culinária italiana', 'Culinaria Italiana')).toBe(1);
    expect(relevanceScore('Python (programming language)', 'Python')).toBe(2);
    expect(relevanceScore('Docker (software)', 'Docker')).toBe(2);
  });
});

test('sanitizeImageUrl aceita só HTTPS da Wikimedia e remove parâmetros de rastreio', () => {
  expect(sanitizeImageUrl('https://upload.wikimedia.org/a.png?utm_source=x')).toBe('https://upload.wikimedia.org/a.png');
  expect(sanitizeImageUrl('http://upload.wikimedia.org/a.png')).toBeNull();
  expect(sanitizeImageUrl('https://evil.example/a.png')).toBeNull();
  expect(sanitizeImageUrl('javascript:alert(1)')).toBeNull();
});

describe('WikipediaImageFinder', () => {
  test('nome só com palavras genéricas usa a imagem padrão sem consultar a API', async () => {
    const calls: string[] = [];
    expect(await finder(fakeFetch({}, calls)).findFor('Curso Completo')).toBe(DEFAULT_COURSE_IMAGE);
    expect(calls).toHaveLength(0);
  });

  test('prefere a linguagem de programação à cobra, mesmo vindo da wiki em inglês', async () => {
    const image = await finder(fakeFetch({
      'pt|Python': [{ title: 'Python (gênero)', thumbnail: thumb('cobra.jpg') }, { title: 'Python', thumbnail: thumb('python-pt.png') }],
      'en|Python': [{ title: 'Python (programming language)', thumbnail: thumb('python-logo.png') }]
    })).findFor('Python Teste');
    expect(image).toBe('https://upload.wikimedia.org/python-logo.png');
  });

  test('ignora resultado irrelevante e cai para a tecnologia principal, em sequência', async () => {
    const calls: string[] = [];
    const image = await finder(fakeFetch({
      'pt|Angular Fallback Demo': [{ title: 'Orbital angular momentum', thumbnail: thumb('optica.jpg') }],
      'pt|Angular': [{ title: 'Angular (framework)', thumbnail: thumb('angular.png') }]
    }, calls)).findFor('Angular: Fallback Demo');

    expect(image).toBe('https://upload.wikimedia.org/angular.png');
    expect(calls).toEqual(['pt|Angular Fallback Demo', 'en|Angular Fallback Demo', 'pt|Angular', 'en|Angular']);
  });

  test('usa cache para o mesmo nome, sem diferenciar maiúsculas', async () => {
    const calls: string[] = [];
    const subject = finder(fakeFetch({ 'pt|Kotlin Cache': [{ title: 'Kotlin', thumbnail: thumb('kotlin.png') }] }, calls));

    const first = await subject.findFor('Kotlin Cache');
    const callsAfterFirst = calls.length;
    expect(await subject.findFor('kotlin cache')).toBe(first);
    expect(calls).toHaveLength(callsAfterFirst);
  });

  test('retorna a imagem padrão quando nada é encontrado', async () => {
    expect(await finder(fakeFetch({})).findFor('Curso Sem Resultado')).toBe(DEFAULT_COURSE_IMAGE);
  });

  test('retorna a imagem padrão quando a API falha (ex.: 429), sem quebrar o cadastro', async () => {
    const failing = (async () => ({ ok: false, status: 429 })) as unknown as typeof fetch;
    expect(await finder(failing).findFor('Curso Com Erro')).toBe(DEFAULT_COURSE_IMAGE);
  });
});
