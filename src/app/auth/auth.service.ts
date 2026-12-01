import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';

import { finalize, firstValueFrom, Observable, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { User } from './user';

/**
 * Estado do usuário logado. A sessão fica num cookie HttpOnly que o JavaScript não lê:
 * o app só sabe quem está logado perguntando à API (/auth/me).
 * As regras de permissão aqui só escondem botões; quem decide de fato é a API.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;
  private loaded?: Promise<void>;

  readonly user = signal<User | null>(null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly canEditCourses = computed(() => this.user() !== null);
  readonly canDeleteCourses = this.isAdmin;

  /** Consulta a sessão atual uma única vez; os guards aguardam esta promessa. */
  ensureLoaded(): Promise<void> {
    this.loaded ??= firstValueFrom(this.http.get<User>(`${this.url}/me`)).then(
      user => this.user.set(user),
      () => this.user.set(null)
    );
    return this.loaded;
  }

  login(email: string, password: string): Observable<User> {
    return this.http.post<User>(`${this.url}/login`, { email, password }).pipe(
      tap(user => {
        this.user.set(user);
        this.loaded = Promise.resolve();
      })
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.url}/logout`, null).pipe(finalize(() => this.clear()));
  }

  /** Sessão vencida ou revogada no servidor. */
  clear(): void {
    this.user.set(null);
    this.loaded = Promise.resolve();
  }
}
