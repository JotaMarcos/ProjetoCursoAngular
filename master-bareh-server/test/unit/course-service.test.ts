import { beforeEach, describe, expect, test } from 'vitest';

import { CourseService } from '../../src/modules/courses/application/course-service.js';
import type { CourseRepository, CourseSearch, ImageFinder } from '../../src/modules/courses/application/ports.js';
import { effectiveSort, searchTerms, type Course, type CourseInput, type CourseLesson, type NewCourse } from '../../src/modules/courses/domain/course.js';
import type { Actor } from '../../src/shared/actor.js';
import { DomainError } from '../../src/shared/domain-error.js';

// Dublê em memória da porta de persistência: testa a regra sem banco.
class InMemoryCourseRepository implements CourseRepository {
  courses: Course[] = [];

  lastSearch: CourseSearch | null = null;

  async search(search: CourseSearch) {
    this.lastSearch = search;
    return { items: this.courses, total: this.courses.length, page: search.page, pageSize: search.pageSize };
  }
  async findById(id: number) { return this.courses.find(course => course.id === id) ?? null; }

  async create(course: NewCourse) {
    const created: Course = {
      id: this.courses.length + 1, duration: null, code: null, releaseDate: null, ...course
    } as Course;
    this.courses.push(created);
    return created;
  }

  async update(id: number, changes: CourseInput) {
    const index = this.courses.findIndex(course => course.id === id);
    if (index === -1) return null;
    const defined = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
    this.courses[index] = { ...this.courses[index]!, ...defined };
    return this.courses[index]!;
  }

  async delete(id: number) {
    const course = await this.findById(id);
    this.courses = this.courses.filter(item => item.id !== id);
    return course;
  }

  async categories() { return []; }

  lessonsByCourse = new Map<number, CourseLesson[]>();
  async lessons(courseId: number) { return this.lessonsByCourse.get(courseId) ?? []; }
}

const youtubeCourse = (id: number, available: boolean): Course => ({
  id, name: 'Java do zero', headline: null, description: 'd', price: 0, rating: null, duration: 120, code: null, releaseDate: null,
  imageUrl: 'https://i.ytimg.com/vi/x/hqdefault.jpg', level: 'iniciante', instructor: 'DevDojo', category: null, students: 0,
  source: { kind: 'youtube', channel: 'DevDojo', channelUrl: 'https://www.youtube.com/@devdojo', playlistUrl: 'https://www.youtube.com/playlist?list=PL1', available }
});

class SpyImageFinder implements ImageFinder {
  searches: string[] = [];
  async findFor(name: string) {
    this.searches.push(name);
    return 'https://upload.wikimedia.org/fake.png';
  }
}

const actor: Actor = { userId: 1, requestId: null };
const input: CourseInput = { name: 'Angular: Signals', description: 'Curso de Signals.', price: 19.9, rating: 4 };

describe('searchTerms (regra do domínio)', () => {
  test('mantém letras com acento e números, em minúsculas', () => {
    expect(searchTerms('Programação  ANGULAR 21')).toEqual(['programação', 'angular', '21']);
  });

  test('descarta pontuação e operadores de busca, sem repetir termos', () => {
    expect(searchTerms("x' & | ! :* () <-> x")).toEqual(['x']);
    expect(searchTerms(' ;;; ')).toEqual([]);
  });

  test('limita a 8 termos de até 40 caracteres', () => {
    const terms = searchTerms(`${'a'.repeat(60)} b c d e f g h i j`);
    expect(terms).toHaveLength(8);
    expect(terms[0]).toHaveLength(40);
  });
});

describe('effectiveSort (regra do domínio)', () => {
  test.each([
    [undefined, true, 'relevancia'],
    [undefined, false, 'populares'],
    ['relevancia', false, 'populares'],
    ['menor-preco', true, 'menor-preco'],
    ['nome', false, 'nome']
  ] as const)('pedido %s com texto=%s vira %s', (sort, hasTerms, expected) => {
    expect(effectiveSort(sort, hasTerms)).toBe(expected);
  });
});

describe('CourseService', () => {
  let repository: InMemoryCourseRepository;
  let images: SpyImageFinder;
  let service: CourseService;

  beforeEach(() => {
    repository = new InMemoryCourseRepository();
    images = new SpyImageFinder();
    service = new CourseService(repository, images);
  });

  test('a busca repassa ao repositório os termos tratados pelo domínio', async () => {
    await service.search({ text: 'Angular  Router!', page: 2, pageSize: 5 });
    expect(repository.lastSearch).toEqual({ terms: ['angular', 'router'], page: 2, pageSize: 5, category: undefined, level: undefined, sort: 'relevancia' });
  });

  test('filtros e ordem chegam ao repositório; sem texto, a ordem padrão é populares', async () => {
    await service.search({ text: '', page: 1, pageSize: 12, category: 'dados', level: 'iniciante' });
    expect(repository.lastSearch).toMatchObject({ terms: [], category: 'dados', level: 'iniciante', sort: 'populares' });
  });

  test('sem imagem informada, busca pelo nome do curso', async () => {
    const created = await service.create(input, actor);
    expect(images.searches).toEqual(['Angular: Signals']);
    expect(created.imageUrl).toBe('https://upload.wikimedia.org/fake.png');
  });

  test('com imagem informada, não faz busca', async () => {
    const created = await service.create({ ...input, imageUrl: '/assets/images/cli.png' }, actor);
    expect(images.searches).toEqual([]);
    expect(created.imageUrl).toBe('/assets/images/cli.png');
  });

  test('edição com imagem nula mantém a imagem atual', async () => {
    const created = await service.create({ ...input, imageUrl: '/assets/images/cli.png' }, actor);
    const updated = await service.update(created.id, { ...input, name: 'Novo nome', imageUrl: null }, actor);
    expect(updated.name).toBe('Novo nome');
    expect(updated.imageUrl).toBe('/assets/images/cli.png');
  });

  test.each([
    ['get', (s: CourseService) => s.get(99)],
    ['update', (s: CourseService) => s.update(99, input, actor)],
    ['remove', (s: CourseService) => s.remove(99, actor)]
  ])('%s de curso inexistente lança "not_found"', async (_name, act) => {
    await expect(act(service)).rejects.toMatchObject({ kind: 'not_found' });
    await expect(act(service)).rejects.toBeInstanceOf(DomainError);
  });

  describe('curso importado do YouTube (ADR 0026)', () => {
    test('aulas públicas na ordem da playlist', async () => {
      repository.courses.push(youtubeCourse(7, true));
      repository.lessonsByCourse.set(7, [{ position: 0, videoId: 'abcdefghijk', title: 'Aula 1', duration: 600 }]);
      expect(await service.lessons(7)).toHaveLength(1);
    });

    test('retirado pelo autor ou desatualizado responde como inexistente, inclusive as aulas', async () => {
      repository.courses.push(youtubeCourse(8, false));
      await expect(service.get(8)).rejects.toMatchObject({ kind: 'not_found' });
      await expect(service.lessons(8)).rejects.toMatchObject({ kind: 'not_found' });
    });

    test('não pode ser editado nem excluído: a sincronização desfaria a mudança', async () => {
      repository.courses.push(youtubeCourse(9, true));
      await expect(service.update(9, input, actor)).rejects.toMatchObject({ kind: 'conflict' });
      await expect(service.remove(9, actor)).rejects.toMatchObject({ kind: 'conflict' });
      expect(repository.courses.find(course => course.id === 9)?.name).toBe('Java do zero');
    });
  });
});
