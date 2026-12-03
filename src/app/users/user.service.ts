import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Registration, Role, User } from '../auth/user';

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

  create(user: Registration & { role: Role }): Observable<User> {
    return this.http.post<User>(this.url, user);
  }

  update(id: number, changes: UserChanges): Observable<User> {
    return this.http.patch<User>(`${this.url}/${id}`, changes);
  }
}
