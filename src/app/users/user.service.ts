import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Role, User } from '../auth/user';

export interface UserChanges {
  role?: Role;
  active?: boolean;
  password?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users`;

  list(): Observable<User[]> {
    return this.http.get<User[]>(this.url);
  }

  create(email: string, password: string, role: Role): Observable<User> {
    return this.http.post<User>(this.url, { email, password, role });
  }

  update(id: number, changes: UserChanges): Observable<User> {
    return this.http.patch<User>(`${this.url}/${id}`, changes);
  }
}
