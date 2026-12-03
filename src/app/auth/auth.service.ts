import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';

import { catchError, finalize, firstValueFrom, Observable, of, shareReplay, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthOptions, Registration, User } from './user';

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
  private options$?: Observable<AuthOptions>;

  readonly user = signal<User | null>(null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly isStudent = computed(() => this.user()?.role === 'student');
  readonly canEditCourses = computed(() => this.user()?.role === 'admin' || this.user()?.role === 'editor');
  readonly canDeleteCourses = this.isAdmin;

  /** Consulta a sessão atual uma única vez; os guards aguardam esta promessa. */
  ensureLoaded(): Promise<void> {
    this.loaded ??= firstValueFrom(this.http.get<User>(`${this.url}/me`)).then(
      user => this.user.set(user),
      () => this.user.set(null)
    );
    return this.loaded;
  }

  /** Recursos da tela de entrada; se a API não responder, mostra só o essencial. */
  options(): Observable<AuthOptions> {
    this.options$ ??= this.http.get<AuthOptions>(`${this.url}/options`).pipe(
      catchError(() => of<AuthOptions>({ registration: true, demo: false, providers: [] })),
      shareReplay(1)
    );
    return this.options$;
  }

  /** login: e-mail ou nome de usuário. */
  login(login: string, password: string): Observable<User> {
    return this.http.post<User>(`${this.url}/login`, { login, password }).pipe(tap(user => this.signedIn(user)));
  }

  register(data: Registration): Observable<User> {
    return this.http.post<User>(`${this.url}/register`, data).pipe(tap(user => this.signedIn(user)));
  }

  /** Entra na conta de demonstração do aluno, sem digitar senha. */
  loginDemo(): Observable<User> {
    return this.http.post<User>(`${this.url}/demo`, null).pipe(tap(user => this.signedIn(user)));
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.url}/logout`, null).pipe(finalize(() => this.clear()));
  }

  /** Sessão vencida ou revogada no servidor. */
  clear(): void {
    this.user.set(null);
    this.loaded = Promise.resolve();
  }

  private signedIn(user: User): void {
    this.user.set(user);
    this.loaded = Promise.resolve();
  }
}
