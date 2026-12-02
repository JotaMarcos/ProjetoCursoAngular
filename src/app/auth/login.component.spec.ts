import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { AuthModule } from './auth.module';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  const setup = (returnUrl: string | null) => {
    TestBed.configureTestingModule({
      imports: [AuthModule],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(returnUrl ? { returnUrl } : {}) } } }
      ]
    });
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    return { fixture, navigate, http: TestBed.inject(HttpTestingController) };
  };

  it('campos com rótulo e autocomplete corretos para gerenciadores de senha', () => {
    const { fixture } = setup(null);
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('label[for="email"]')).not.toBeNull();
    expect(element.querySelector('#email')?.getAttribute('autocomplete')).toBe('username');
    expect(element.querySelector('#password')?.getAttribute('autocomplete')).toBe('current-password');
  });

  it('login certo volta para a página pedida', () => {
    const { fixture, navigate, http } = setup('/course/new');
    Object.assign(fixture.componentInstance, { email: 'editor@cursos.test', password: 'senha-correta-123' });
    fixture.componentInstance.submit();
    http.expectOne('/api/auth/login').flush({ id: 2, email: 'editor@cursos.test', role: 'editor', active: true });
    expect(navigate).toHaveBeenCalledWith('/course/new');
  });

  it('não redireciona para outro site depois do login', () => {
    const { fixture, navigate, http } = setup('https://site-malicioso.example');
    fixture.componentInstance.submit();
    http.expectOne('/api/auth/login').flush({ id: 2, email: 'e@cursos.test', role: 'editor', active: true });
    expect(navigate).toHaveBeenCalledWith('/courses');
  });

  it('login errado mostra a mensagem da API como alerta e limpa a senha', () => {
    const { fixture, http } = setup(null);
    Object.assign(fixture.componentInstance, { email: 'editor@cursos.test', password: 'errada' });
    fixture.componentInstance.submit();
    http.expectOne('/api/auth/login').flush({ error: 'E-mail ou senha inválidos.' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent.trim()).toBe('E-mail ou senha inválidos.');
    expect(fixture.componentInstance.password).toBe('');
  });
});
