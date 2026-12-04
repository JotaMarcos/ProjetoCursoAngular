import type { Actor } from '../../../shared/actor.js';
import {
  courseNotFound,
  effectiveSort,
  importedCourseIsReadOnly,
  searchTerms,
  type Category,
  type Course,
  type CourseInput,
  type CourseLesson,
  type CoursePage,
  type CourseQuery
} from '../domain/course.js';
import type { CourseRepository, ImageFinder } from './ports.js';

export class CourseService {
  constructor(
    private readonly repository: CourseRepository,
    private readonly imageFinder: ImageFinder
  ) {}

  search({ text, page, pageSize, category, level, sort }: CourseQuery): Promise<CoursePage> {
    const terms = searchTerms(text);
    return this.repository.search({ terms, page, pageSize, category, level, sort: effectiveSort(sort, terms.length > 0) });
  }

  categories(): Promise<Category[]> {
    return this.repository.categories();
  }

  /** Curso retirado pelo autor ou desatualizado (ADR 0026) responde como inexistente. */
  async get(id: number): Promise<Course> {
    const course = await this.repository.findById(id);
    if (!course || course.source?.available === false) {
      throw courseNotFound(id);
    }
    return course;
  }

  async lessons(id: number): Promise<CourseLesson[]> {
    await this.get(id);
    return this.repository.lessons(id);
  }

  /** Sem imagem informada, busca uma pelo nome do curso; o cadastro nunca falha por causa dela. */
  async create(input: CourseInput, actor: Actor): Promise<Course> {
    const imageUrl = input.imageUrl || (await this.imageFinder.findFor(input.name));
    return this.repository.create({ ...input, imageUrl }, actor);
  }

  async update(id: number, input: CourseInput, actor: Actor): Promise<Course> {
    await this.assertEditable(id);
    // Apagar a imagem não deixa o curso sem nenhuma: ausente mantém a atual.
    const changes = input.imageUrl === null ? { ...input, imageUrl: undefined } : input;
    const course = await this.repository.update(id, changes, actor);
    if (!course) {
      throw courseNotFound(id);
    }
    return course;
  }

  async remove(id: number, actor: Actor): Promise<Course> {
    await this.assertEditable(id);
    const course = await this.repository.delete(id, actor);
    if (!course) {
      throw courseNotFound(id);
    }
    return course;
  }

  /** Curso importado segue a playlist: a próxima sincronização desfaria qualquer edição. */
  private async assertEditable(id: number): Promise<void> {
    const course = await this.repository.findById(id);
    if (course?.source) {
      throw importedCourseIsReadOnly();
    }
  }
}
