import { beforeEach, describe, expect, test } from 'vitest';

import { CourseService } from '../../src/modules/courses/application/course-service.js';
import type { CourseRepository, ImageFinder } from '../../src/modules/courses/application/ports.js';
import type { Course, CourseInput, NewCourse } from '../../src/modules/courses/domain/course.js';
import type { Actor } from '../../src/shared/actor.js';
import { DomainError } from '../../src/shared/domain-error.js';

// Dublê em memória da porta de persistência: testa a regra sem banco.
class InMemoryCourseRepository implements CourseRepository {
  courses: Course[] = [];

  async list() { return this.courses; }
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
}

class SpyImageFinder implements ImageFinder {
  searches: string[] = [];
  async findFor(name: string) {
    this.searches.push(name);
    return 'https://upload.wikimedia.org/fake.png';
  }
}

const actor: Actor = { userId: 1, requestId: null };
const input: CourseInput = { name: 'Angular: Signals', description: 'Curso de Signals.', price: 19.9, rating: 4 };

describe('CourseService', () => {
  let repository: InMemoryCourseRepository;
  let images: SpyImageFinder;
  let service: CourseService;

  beforeEach(() => {
    repository = new InMemoryCourseRepository();
    images = new SpyImageFinder();
    service = new CourseService(repository, images);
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
});
