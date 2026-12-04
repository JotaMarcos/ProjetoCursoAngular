import type { Actor } from '../../../shared/actor.js';
import type { Category, Course, CourseInput, CourseLesson, CoursePage, Level, NewCourse, Sort } from '../domain/course.js';
import type { Enrollment } from '../domain/enrollment.js';
import type { Channel, ChannelSource, ImportedCourse, Lesson, Playlist } from '../domain/youtube.js';

// Portas: o caso de uso depende destas interfaces, nunca do PostgreSQL ou da Wikipedia.
// As alterações recebem o Actor: o adaptador grava a autoria e a auditoria na mesma transação.

export interface CourseSearch {
  /** Termos já tratados pelo domínio (searchTerms); vazio lista todos. */
  terms: string[];
  page: number;
  pageSize: number;
  category?: string | undefined;
  level?: Level | undefined;
  /** Já resolvida pelo domínio (effectiveSort). */
  sort: Sort;
}

export interface CourseRepository {
  search(search: CourseSearch): Promise<CoursePage>;
  findById(id: number): Promise<Course | null>;
  /** Lança DomainError "conflict" se o código já existir e "not_found" se a categoria não existir. */
  create(course: NewCourse, actor: Actor): Promise<Course>;
  /** Retorna null se o curso não existir. */
  update(id: number, changes: CourseInput, actor: Actor): Promise<Course | null>;
  /** Retorna o curso removido, ou null se não existia. */
  delete(id: number, actor: Actor): Promise<Course | null>;
  /** Categorias em ordem de exibição, com a quantidade de cursos visíveis de cada uma. */
  categories(): Promise<Category[]>;
  /** Aulas do curso, em ordem; vazio para curso sem aulas cadastradas. */
  lessons(courseId: number): Promise<CourseLesson[]>;
}

export interface EnrollmentRepository {
  /** true se criou; false se já existia. Lança "not_found" se o curso não existir. */
  enroll(userId: number, courseId: number): Promise<boolean>;
  listForUser(userId: number): Promise<Enrollment[]>;
  find(userId: number, courseId: number): Promise<Enrollment | null>;
  /** Retorna null se não houver matrícula. */
  updateProgress(userId: number, courseId: number, progress: number): Promise<Enrollment | null>;
  /** false se não havia matrícula. */
  cancel(userId: number, courseId: number): Promise<boolean>;
  /**
   * Cursos em que a pessoa ainda não está matriculada: primeiro das categorias que ela já cursa,
   * depois os mais populares.
   */
  recommend(userId: number, limit: number): Promise<Course[]>;
}

/** YouTube Data API v3 (ADR 0026). Erros de cota ou de rede lançam exceção. */
export interface YoutubeCatalog {
  /** null se o canal não existir mais. */
  findChannel(ref: ChannelSource['ref']): Promise<Channel | null>;
  /** Playlists públicas do canal. */
  playlists(channelId: string): Promise<Playlist[]>;
  /** Aulas públicas e incorporáveis da playlist, na ordem dela. */
  lessons(playlistId: string): Promise<Lesson[]>;
}

export interface CatalogRepository {
  /** Grava ou atualiza o canal e devolve o id interno. */
  saveChannel(channel: Channel): Promise<number>;
  /** Cria ou atualiza o curso da playlist e troca a lista de aulas; volta a exibir se estava retirado. */
  saveCourse(channelId: number, course: ImportedCourse): Promise<'created' | 'updated'>;
  /** Retira do catálogo os cursos do canal cujas playlists não vieram nesta sincronização; devolve quantos. */
  retireMissing(channelId: number, keptPlaylistIds: string[]): Promise<number>;
  markChannelSynced(channelId: number): Promise<void>;
  /** Última sincronização completa de algum canal; null se nunca houve. */
  lastSync(): Promise<Date | null>;
}

export interface ImageFinder {
  /** Nunca falha: sem resultado, devolve a imagem padrão. */
  findFor(courseName: string): Promise<string>;
}
