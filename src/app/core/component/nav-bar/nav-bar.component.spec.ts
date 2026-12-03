import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../../../auth/auth.service';
import { CoreModule } from '../../core.module';
import { NavBarComponent } from './nav-bar.component';

describe('NavBarComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CoreModule],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()]
    });
  });

  const links = (element: HTMLElement) => Array.from(element.querySelectorAll('a.nav-link, button.btn')).map(item => item.textContent.trim());

  it('visitante vê Cursos, Entrar e Criar conta', () => {
    const fixture = TestBed.createComponent(NavBarComponent);
    fixture.detectChanges();
    expect(links(fixture.nativeElement)).toEqual(['Cursos', 'Ajuda', 'Entrar']);
    expect(fixture.nativeElement.querySelector('a[href="/cadastro"]').textContent.trim()).toBe('Criar conta');
  });

  it('editor vê o primeiro nome, o perfil e Sair, sem o menu Usuários', () => {
    TestBed.inject(AuthService).user.set({ id: 2, username: 'editora', name: 'Ana Souza', email: 'editor@cursos.test', role: 'editor', active: true, demo: false });
    const fixture = TestBed.createComponent(NavBarComponent);
    fixture.detectChanges();
    expect(links(fixture.nativeElement)).toEqual(['Cursos', 'Meu painel', 'Meus cursos', 'Gerenciar cursos', 'Ajuda', 'Sair']);
    expect(fixture.nativeElement.textContent).toContain('Olá, Ana');
    expect(fixture.nativeElement.textContent).toContain('Editor');
    expect(fixture.nativeElement.textContent).not.toContain('editor@cursos.test');
  });

  it('admin vê Usuários; Sair encerra a sessão na API e limpa o usuário', () => {
    const auth = TestBed.inject(AuthService);
    auth.user.set({ id: 1, username: 'master-bareh-admin', name: 'Admin', email: 'admin@cursos.test', role: 'admin', active: true, demo: false });
    const fixture = TestBed.createComponent(NavBarComponent);
    fixture.detectChanges();
    expect(links(fixture.nativeElement)).toEqual(['Cursos', 'Meu painel', 'Meus cursos', 'Gerenciar cursos', 'Painel admin', 'Usuários', 'Ajuda', 'Sair']);

    fixture.componentInstance.logout();
    TestBed.inject(HttpTestingController).expectOne('/api/auth/logout').flush(null, { status: 204, statusText: 'No Content' });
    expect(auth.user()).toBeNull();
  });

  it('aluno vê Meus cursos, sem Gerenciar cursos', () => {
    TestBed.inject(AuthService).user.set({ id: 3, username: 'maria', name: 'Maria', email: 'maria@gmail.com', role: 'student', active: true, demo: false });
    const fixture = TestBed.createComponent(NavBarComponent);
    fixture.detectChanges();
    expect(links(fixture.nativeElement)).toEqual(['Cursos', 'Meu painel', 'Meus cursos', 'Ajuda', 'Sair']);
  });

  it('abre e fecha o menu pelo botão (telas pequenas)', () => {
    const fixture = TestBed.createComponent(NavBarComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const toggler = element.querySelector<HTMLButtonElement>('.navbar-toggler')!;
    const menu = () => element.querySelector('.navbar-collapse')!;

    expect(menu().classList.contains('show')).toBe(false);
    expect(toggler.getAttribute('aria-expanded')).toBe('false');

    toggler.click();
    fixture.detectChanges();
    expect(menu().classList.contains('show')).toBe(true);
    expect(toggler.getAttribute('aria-expanded')).toBe('true');

    toggler.click();
    fixture.detectChanges();
    expect(menu().classList.contains('show')).toBe(false);
  });
});
