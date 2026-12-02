import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from './auth.service';
import { User } from './user';

describe('AuthService', () => {
  const editor: User = { id: 2, email: 'editor@cursos.test', role: 'editor', active: true };
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withXhr()), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('ensureLoaded consulta /auth/me uma única vez e guarda o usuário', async () => {
    const first = auth.ensureLoaded();
    const second = auth.ensureLoaded();
    http.expectOne('/api/auth/me').flush(editor);
    await Promise.all([first, second]);
    expect(auth.user()).toEqual(editor);
    expect(auth.canEditCourses()).toBe(true);
    expect(auth.canDeleteCourses()).toBe(false);
  });

  it('sem sessão (401), fica como visitante', async () => {
    const loaded = auth.ensureLoaded();
    http.expectOne('/api/auth/me').flush({ error: 'Faça login para continuar.' }, { status: 401, statusText: 'Unauthorized' });
    await loaded;
    expect(auth.user()).toBeNull();
    expect(auth.canEditCourses()).toBe(false);
  });

  it('login envia as credenciais e passa a ter o usuário; admin pode excluir', () => {
    auth.login('admin@cursos.test', 'senha-correta-123').subscribe();
    const request = http.expectOne('/api/auth/login');
    expect(request.request.body).toEqual({ email: 'admin@cursos.test', password: 'senha-correta-123' });
    request.flush({ ...editor, id: 1, role: 'admin' });
    expect(auth.isAdmin()).toBe(true);
    expect(auth.canDeleteCourses()).toBe(true);
  });

  it('logout limpa o usuário mesmo se a API falhar', () => {
    auth.user.set(editor);
    auth.logout().subscribe({ error: () => undefined });
    http.expectOne('/api/auth/logout').flush(null, { status: 500, statusText: 'Erro' });
    expect(auth.user()).toBeNull();
  });
});
