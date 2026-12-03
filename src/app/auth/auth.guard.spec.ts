import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { canEditCourses, isAdmin, isGuest, safeReturnUrl } from './auth.guard';
import { AuthService } from './auth.service';
import { Role } from './user';

describe('guards de autenticação', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()] });
    // Sessão já conhecida: o guard não precisa consultar a API.
    TestBed.inject(AuthService).clear();
  });

  const loginAs = (role: Role) => TestBed.inject(AuthService).user.set({ id: 1, username: 'x', name: 'X', email: 'x@cursos.test', role, active: true, demo: false });
  const run = (guard: typeof isAdmin, url: string) => TestBed.runInInjectionContext(
    () => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)
  ) as Promise<boolean | UrlTree>;
  const serialize = (result: boolean | UrlTree) => (result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result);

  it('visitante vai para o login com o caminho de volta', async () => {
    expect(serialize(await run(canEditCourses, '/course/new'))).toBe('/login?returnUrl=%2Fcourse%2Fnew');
  });

  it('editor acessa o cadastro, mas é mandado para a lista ao abrir /users', async () => {
    loginAs('editor');
    expect(await run(canEditCourses, '/course/new')).toBe(true);
    expect(serialize(await run(isAdmin, '/users'))).toBe('/courses');
  });

  it('aluno não abre o cadastro de curso', async () => {
    loginAs('student');
    expect(serialize(await run(canEditCourses, '/course/new'))).toBe('/courses');
  });

  it('entrar e criar conta: só para visitante', async () => {
    expect(await run(isGuest, '/login')).toBe(true);
    loginAs('student');
    expect(serialize(await run(isGuest, '/login'))).toBe('/courses');
  });

  it('admin acessa /users', async () => {
    loginAs('admin');
    expect(await run(isAdmin, '/users')).toBe(true);
  });
});

describe('safeReturnUrl', () => {
  it.each([
    ['/course/new', '/course/new'],
    [null, '/courses'],
    ['https://site-malicioso.example', '/courses'],
    ['//site-malicioso.example', '/courses'],
    ['/\\site-malicioso.example', '/courses']
  ])('%s vira %s', (value, expected) => {
    expect(safeReturnUrl(value)).toBe(expected);
  });
});
