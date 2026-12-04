import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { Observable, shareReplay } from 'rxjs';

import { environment } from '../../environments/environment';
import { Category, Course, CourseFilters, CoursePage, Lesson } from './course';

@Injectable({
  providedIn: 'root'
})
export class CourseService {
  private readonly coursesUrl = `${environment.apiUrl}/courses`;
  private readonly httpClient = inject(HttpClient);
  private categories$?: Observable<Category[]>;

  /** Busca textual no servidor (nome, código e descrição), paginada, com filtros da vitrine. */
  search(text: string, page: number, pageSize: number, filters: CourseFilters = {}): Observable<CoursePage> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (text.trim()) {
      params = params.set('q', text.trim());
    }
    for (const key of ['category', 'level', 'sort'] as const) {
      const value = filters[key];
      if (value) {
        params = params.set(key, value);
      }
    }
    return this.httpClient.get<CoursePage>(this.coursesUrl, { params });
  }

  /** Mudam pouco: uma consulta por visita. */
  categories(): Observable<Category[]> {
    this.categories$ ??= this.httpClient.get<Category[]>(`${environment.apiUrl}/categories`).pipe(shareReplay(1));
    return this.categories$;
  }

  retrieveById(id: number): Observable<Course> {
    return this.httpClient.get<Course>(`${this.coursesUrl}/${id}`);
  }

  /** Aulas do curso do YouTube, públicas; vazio para curso cadastrado na plataforma. */
  lessons(id: number): Observable<Lesson[]> {
    return this.httpClient.get<Lesson[]>(`${this.coursesUrl}/${id}/lessons`);
  }

  save(course: Course): Observable<Course> {
    // A API recebe a categoria pelo id; "category" e "students" são só de leitura.
    const payload: Record<string, unknown> = { ...course, categoryId: course.categoryId === undefined ? course.category?.id ?? null : course.categoryId };
    delete payload['category'];
    delete payload['students'];
    delete payload['source'];
    return course.id
      ? this.httpClient.put<Course>(`${this.coursesUrl}/${course.id}`, payload)
      : this.httpClient.post<Course>(this.coursesUrl, payload);
  }

  deleteById(id: number): Observable<void> {
    return this.httpClient.delete<void>(`${this.coursesUrl}/${id}`);
  }
}
