import { HttpClient, provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withXhr(), withInterceptors([authInterceptor])), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(AuthService).user.set({ id: 2, username: 'editor', name: 'Editora', email: 'editor@cursos.test', role: 'editor', active: true, demo: false });
  });

  it('401 numa chamada comum: limpa o usuário e leva ao login', () => {
    http.put('/api/courses/1', {}).subscribe({ error: () => undefined });
    backend.expectOne('/api/courses/1').flush({ error: 'Faça login para continuar.' }, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(AuthService).user()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/' } });
  });

  it('401 do próprio login não redireciona (a tela mostra o erro)', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    backend.expectOne('/api/auth/login').flush({ error: 'E-mail ou senha inválidos.' }, { status: 401, statusText: 'Unauthorized' });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('403 não desloga: o usuário só não tem permissão', () => {
    http.delete('/api/courses/1').subscribe({ error: () => undefined });
    backend.expectOne('/api/courses/1').flush({ error: 'Seu perfil não permite esta ação.' }, { status: 403, statusText: 'Forbidden' });
    expect(TestBed.inject(AuthService).user()).not.toBeNull();
  });
});
