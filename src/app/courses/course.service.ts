import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Course, CoursePage } from './course';

@Injectable({
  providedIn: 'root'
})

export class CourseService {

  private coursesUrl = `${environment.apiUrl}/courses`;

  private readonly httpClient = inject(HttpClient);

  /** Busca textual no servidor (nome, código e descrição), paginada. */
  search(text: string, page: number, pageSize: number): Observable<CoursePage> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (text.trim()) {
      params = params.set('q', text.trim());
    }
    return this.httpClient.get<CoursePage>(this.coursesUrl, { params });
  }

  retrieveById(id: number): Observable<Course> {
      return this.httpClient.get<Course>(`${this.coursesUrl}/${id}`);
  }

  save(course: Course): Observable<Course> {
    if (course.id) {
        return this.httpClient.put<Course>(`${this.coursesUrl}/${course.id}`, course);
    } else {
        return this.httpClient.post<Course>(this.coursesUrl, course);
    }
  }

  deleteById(id: number): Observable<void> {
    return this.httpClient.delete<void>(`${this.coursesUrl}/${id}`);
  }

}
