import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Enrollment } from './course';

/** Matrículas da pessoa logada; a API identifica quem é pela sessão. */
@Injectable({ providedIn: 'root' })
export class EnrollmentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/enrollments`;

  mine(): Observable<Enrollment[]> {
    return this.http.get<Enrollment[]>(this.url);
  }

  /** Idempotente: matricular de novo devolve a mesma matrícula. */
  enroll(courseId: number): Observable<Enrollment> {
    return this.http.put<Enrollment>(`${this.url}/${courseId}`, null);
  }

  updateProgress(courseId: number, progress: number): Observable<Enrollment> {
    return this.http.patch<Enrollment>(`${this.url}/${courseId}`, { progress });
  }

  cancel(courseId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${courseId}`);
  }
}
