import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { DEFAULT_CURRENCY_CODE, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { of, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { Role } from '../auth/user';
import { Course, CoursePage } from './course';
import { CourseListComponent, PAGE_SIZE, SEARCH_DEBOUNCE_MS } from './course-list.component';
import { CourseModule } from './course.module';
import { CourseService } from './course.service';

describe('CourseListComponent', () => {
  const courses = [
    { id: 1, name: 'Angular: CLI', code: 'XLF-1212', rating: 3, price: 12.99, releaseDate: '2019-11-02', imageUrl: '/a.png' },
    { id: 2, name: 'Angular: Forms', code: null, rating: 4, price: 2, releaseDate: null, imageUrl: '/b.png' }
  ] as Course[];
  const page = (items: Course[], total = items.length, current = 1): CoursePage => ({ items, total, page: current, pageSize: PAGE_SIZE });

  let courseService: { search: ReturnType<typeof vi.fn>; deleteById: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    courseService = {
      search: vi.fn(() => of(page(courses))),
      deleteById: vi.fn(() => of(undefined))
    };

    await TestBed.configureTestingModule({
      imports: [CourseModule],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting(), { provide: CourseService, useValue: courseService }]
    }).compileComponents();
  });

  afterEach(() => vi.useRealTimers());

  const loginAs = (role: Role | null) =>
    TestBed.inject(AuthService).user.set(role ? { id: 1, username: role, name: 'Pessoa', email: `${role}@cursos.test`, role, active: true, demo: false } : null);

  const render = () => {
    const fixture = TestBed.createComponent(CourseListComponent);
    fixture.detectChanges();
    return fixture;
  };
  const element = (fixture: ReturnType<typeof render>): HTMLElement => fixture.nativeElement;
  // A tabela (telas médias e grandes) e os cartões (telas pequenas) trazem as mesmas ações.
  const tableActions = (root: HTMLElement) => Array.from(root.querySelectorAll('tbody a, tbody button')).map(item => item.textContent.trim());
  const status = (root: HTMLElement) => root.querySelector('[role="status"]')!.textContent.trim();

  it('carrega a primeira página ao abrir e anuncia o total', () => {
    const fixture = render();
    expect(courseService.search).toHaveBeenCalledWith('', 1, PAGE_SIZE);
    expect(element(fixture).querySelectorAll('tbody tr').length).toBe(2);
    expect(element(fixture).querySelectorAll('li.card').length).toBe(2);
    expect(status(element(fixture))).toBe('2 cursos encontrados.');
  });

  it('visitante vê a lista, mas nenhuma ação de cadastro, edição ou exclusão', () => {
    loginAs(null);
    const root = element(render());
    expect(root.querySelector('a[href="/course/new"]')).toBeNull();
    expect(tableActions(root)).toEqual([]);
  });

  it('editor vê Cadastrar e Editar, mas não Excluir', () => {
    loginAs('editor');
    const root = element(render());
    expect(root.querySelector('a[href="/course/new"]')?.textContent.trim()).toBe('Cadastrar curso');
    expect(tableActions(root)).toEqual(['Editar', 'Editar']);
  });

  it('admin vê também Excluir, que pede confirmação antes de excluir', () => {
    loginAs('admin');
    const fixture = render();
    expect(tableActions(element(fixture))).toEqual(['Editar', 'Excluir', 'Editar', 'Excluir']);

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fixture.componentInstance.confirmDelete(courses[0]!);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Angular: CLI'));
    expect(courseService.deleteById).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fixture.componentInstance.confirmDelete(courses[0]!);
    expect(courseService.deleteById).toHaveBeenCalledWith(1);
    expect(courseService.search).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });

  it('busca no servidor só depois da pausa na digitação', () => {
    vi.useFakeTimers();
    const fixture = render();
    courseService.search.mockReturnValue(of(page([courses[1]!])));

    fixture.componentInstance.onSearch('f');
    fixture.componentInstance.onSearch('forms');
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1);
    expect(courseService.search).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(courseService.search).toHaveBeenLastCalledWith('forms', 1, PAGE_SIZE);
    expect(courseService.search).toHaveBeenCalledTimes(2);
    expect(element(fixture).querySelectorAll('tbody tr').length).toBe(1);
  });

  it('busca sem resultado mostra o aviso e o atalho para ver todos', () => {
    vi.useFakeTimers();
    const fixture = render();
    courseService.search.mockReturnValue(of(page([])));
    fixture.componentInstance.onSearch('xyz');
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    fixture.detectChanges();

    expect(status(element(fixture))).toBe('Nenhum curso encontrado para "xyz".');
    expect(element(fixture).textContent).toContain('Ver todos os cursos');
  });

  it('pagina pelo servidor e marca a página atual', () => {
    courseService.search.mockReturnValue(of(page(courses, 30)));
    const fixture = render();
    expect(fixture.componentInstance.totalPages).toBe(3);

    courseService.search.mockReturnValue(of(page(courses, 30, 2)));
    fixture.componentInstance.goToPage(2);
    fixture.detectChanges();
    expect(courseService.search).toHaveBeenLastCalledWith('', 2, PAGE_SIZE);
    expect(element(fixture).querySelector('[aria-current="page"]')?.textContent.trim()).toBe('2');
    expect(status(element(fixture))).toBe('30 cursos encontrados. Página 2 de 3.');
  });

  it('falha ao carregar mostra o aviso e permite tentar de novo', () => {
    courseService.search.mockReturnValue(throwError(() => new Error('offline')));
    const fixture = render();
    expect(element(fixture).querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar os cursos');
    expect(element(fixture).querySelector('table')).toBeNull();

    courseService.search.mockReturnValue(of(page(courses)));
    fixture.componentInstance.retry();
    fixture.detectChanges();
    expect(element(fixture).querySelector('.alert-warning')).toBeNull();
    expect(element(fixture).querySelectorAll('tbody tr').length).toBe(2);
  });

  it('mostra preço em reais, data brasileira e "não informado" para campo vazio', () => {
    registerLocaleData(localePt);
    TestBed.overrideProvider(LOCALE_ID, { useValue: 'pt-BR' });
    TestBed.overrideProvider(DEFAULT_CURRENCY_CODE, { useValue: 'BRL' });
    const rows = element(render()).querySelectorAll('tbody tr');
    const cells = (row: number) => Array.from(rows[row]!.querySelectorAll('td')).map(cell => cell.textContent.trim());

    expect(cells(0)[2]).toBe('XLF-1212');
    expect(cells(0)[3]).toMatch(/^R\$\s12,99$/);
    expect(cells(0)[4]).toBe('02/11/2019');
    expect(cells(1)[2]).toBe('não informado');
    expect(rows[0]!.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Avaliação 3 de 5');
  });
});
