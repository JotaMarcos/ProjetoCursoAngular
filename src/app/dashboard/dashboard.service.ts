import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { AdminDashboard, LearningSummary, Period } from './dashboard';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  admin(days: Period): Observable<AdminDashboard> {
    return this.http.get<AdminDashboard>(`${environment.apiUrl}/dashboard/admin`, { params: { days } });
  }

  summary(): Observable<LearningSummary> {
    return this.http.get<LearningSummary>(`${environment.apiUrl}/enrollments/summary`);
  }
}
