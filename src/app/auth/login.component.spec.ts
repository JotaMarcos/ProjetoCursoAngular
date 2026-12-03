import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { AuthModule } from './auth.module';
import { LoginComponent } from './login.component';
import { User } from './user';

const editor: User = { id: 2, username: 'editora', name: 'Editora', email: 'editor@cursos.test', role: 'editor', active: true, demo: false };

describe('LoginComponent', () => {
  const setup = (returnUrl: string | null, options: object = { registration: true, demo: true, providers: [] }, erro: string | null = null) => {
    TestBed.configureTestingModule({
      imports: [AuthModule],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ ...(returnUrl ? { returnUrl } : {}), ...(erro ? { erro } : {}) }) } } }
      ]
    });
    const fixture = TestBed.createComponent(LoginComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/auth/options').flush(options);
    fixture.detectChanges();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    return { fixture, navigate, http, element: fixture.nativeElement as HTMLElement };
  };

  it('campos com rótulo e autocomplete corretos para gerenciadores de senha', () => {
    const { element } = setup(null);
    expect(element.querySelector('label[for="login"]')!.textContent).toContain('E-mail ou nome de usuário');
    expect(element.querySelector('#login')?.getAttribute('autocomplete')).toBe('username');
    expect(element.querySelector('#password')?.getAttribute('autocomplete')).toBe('current-password');
  });

  it('mostrar senha troca o tipo do campo e informa o estado ao leitor de tela', () => {
    const { fixture, element } = setup(null);
    const toggle = element.querySelector<HTMLButtonElement>('.mb-password-toggle')!;
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    expect(element.querySelector('#password')!.getAttribute('type')).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.textContent).toContain('Ocultar');
  });

  it('login certo, por nome de usuário, volta para a página pedida', () => {
    const { fixture, navigate, http } = setup('/course/new');
    Object.assign(fixture.componentInstance, { login: 'editora', password: 'senha-correta-123' });
    fixture.componentInstance.submit();
    const request = http.expectOne('/api/auth/login');
    expect(request.request.body).toEqual({ login: 'editora', password: 'senha-correta-123' });
    request.flush(editor);
    expect(navigate).toHaveBeenCalledWith('/course/new');
  });

  it('não redireciona para outro site depois do login', () => {
    const { fixture, navigate, http } = setup('https://site-malicioso.example');
    fixture.componentInstance.submit();
    http.expectOne('/api/auth/login').flush(editor);
    expect(navigate).toHaveBeenCalledWith('/courses');
  });

  it('login errado mostra a mensagem da API como alerta e limpa a senha', () => {
    const { fixture, http } = setup(null);
    Object.assign(fixture.componentInstance, { login: 'editora', password: 'errada' });
    fixture.componentInstance.submit();
    http.expectOne('/api/auth/login').flush({ error: 'Usuário, e-mail ou senha inválidos.' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent.trim()).toBe('Usuário, e-mail ou senha inválidos.');
    expect(fixture.componentInstance.password).toBe('');
  });

  it('falha no login ou na demo não marca os campos como esquecidos; o login digitado fica', async () => {
    const { fixture, http, element } = setup(null);
    await fixture.whenStable();
    const form = element.querySelector('form')!;
    Object.assign(fixture.componentInstance, { login: 'editora', password: 'errada' });
    fixture.detectChanges();
    await fixture.whenStable();
    form.dispatchEvent(new Event('submit'));
    http.expectOne('/api/auth/login').flush({ error: 'Usuário, e-mail ou senha inválidos.' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelectorAll('.is-invalid').length).toBe(0);
    expect(fixture.componentInstance.login).toBe('editora');

    element.querySelector<HTMLInputElement>('#login')!.dispatchEvent(new Event('blur'));
    fixture.componentInstance.tryDemo();
    http.expectOne('/api/auth/demo').flush({ error: 'A conta de demonstração não está disponível.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelectorAll('.is-invalid').length).toBe(0);
    expect(element.querySelector('[role="alert"]')!.textContent).toContain('demonstração não está disponível');
  });

  it('botão de demonstração entra como aluno sem senha', () => {
    const { element, http, navigate } = setup(null);
    const demo = Array.from(element.querySelectorAll('button')).find(button => button.textContent!.includes('Experimentar como aluno'))!;
    demo.click();
    const request = http.expectOne('/api/auth/demo');
    expect(request.request.body).toBeNull();
    request.flush({ ...editor, role: 'student', demo: true });
    expect(navigate).toHaveBeenCalledWith('/courses');
  });

  it('sem demo na API, o botão não aparece; o link de cadastro continua', () => {
    const { element } = setup(null, { registration: true, demo: false, providers: [] });
    expect(element.textContent).not.toContain('Experimentar como aluno');
    expect(element.querySelector('a[href="/cadastro"]')!.textContent).toContain('Criar conta grátis');
  });

  it('aviso de Caps Lock', () => {
    const { fixture, element } = setup(null);
    fixture.componentInstance.checkCapsLock({ getModifierState: () => true } as unknown as KeyboardEvent);
    fixture.detectChanges();
    expect(element.querySelector('#senha-caps')!.textContent).toContain('Caps Lock ligado');
  });

  it('mostra só os provedores configurados, como links que levam o caminho de volta', () => {
    const { element } = setup('/course/new', { registration: true, demo: false, providers: ['google', 'github'] });
    const links = Array.from(element.querySelectorAll<HTMLAnchorElement>('.mb-provider-button'));
    expect(links.map(link => link.textContent!.trim())).toEqual(['Continuar com Google (Gmail)', 'Continuar com GitHub']);
    expect(links[0]!.getAttribute('href')).toBe('/api/auth/oauth/google/start?returnUrl=%2Fcourse%2Fnew');
  });

  it('volta do provedor com falha: explica o motivo em linguagem simples', () => {
    const { element } = setup(null, undefined, 'email-nao-verificado');
    expect(element.querySelector('[role="alert"]')!.textContent).toContain('O provedor não confirmou o seu e-mail');
  });
});