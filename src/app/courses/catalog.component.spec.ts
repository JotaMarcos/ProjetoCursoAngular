import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { of, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { CatalogComponent, CATALOG_DEBOUNCE_MS, CATALOG_PAGE_SIZE } from './catalog.component';
import { Course, CoursePage } from './course';
import { CourseModule } from './course.module';
import { CourseService } from './course.service';

const course = (id: number, extra: Partial<Course> = {}): Course => Object.assign(new Course(), {
  id, name: `Curso ${id}`, headline: 'Uma frase curta.', description: 'd', price: 49.9, rating: 4.5, code: null,
  duration: 90, releaseDate: null, imageUrl: '/assets/images/default-course.svg', level: 'iniciante',
  instructor: 'Equipe Master Bareh', category: { id: 1, slug: 'dados', name: 'Dados e análise' }, students: 3, ...extra
});
const page = (items: Course[], total = items.length): CoursePage => ({ items, total, page: 1, pageSize: CATALOG_PAGE_SIZE });

describe('CatalogComponent', () => {
  let service: { search: ReturnType<typeof vi.fn>; categories: ReturnType<typeof vi.fn> };

  const setup = (query: Record<string, string> = {}) => {
    service = {
      search: vi.fn(() => of(page([course(1), course(2, { price: 0, students: 0, category: null })]))),
      categories: vi.fn(() => of([
        { id: 1, slug: 'dados', name: 'Dados e análise', icon: 'fa-chart-line', courseCount: 2 },
        { id: 2, slug: 'design', name: 'Design', icon: 'fa-pen-ruler', courseCount: 1 }
      ]))
    };
    TestBed.configureTestingModule({
      imports: [CourseModule],
      providers: [
        provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting(),
        { provide: CourseService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } }
      ]
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(CatalogComponent);
    fixture.detectChanges();
    return { fixture, navigate, root: fixture.nativeElement as HTMLElement };
  };

  afterEach(() => vi.useRealTimers());

  it('mostra os cursos em cartões com categoria, subtítulo, alunos, nível e preço', () => {
    const { root } = setup();
    const cards = root.querySelectorAll('app-course-card');
    expect(cards).toHaveLength(2);
    const first = cards[0]!.textContent!;
    expect(first).toContain('Dados e análise');
    expect(first).toContain('Uma frase curta.');
    expect(first).toContain('3 alunos');
    expect(first).toContain('1 h 30 min');
    expect(first).toContain('Iniciante');
    expect(cards[1]!.textContent).toContain('Gratuito');
    expect(cards[1]!.textContent).toContain('Seja o primeiro aluno');
    expect(cards[0]!.querySelector('a.stretched-link')!.getAttribute('href')).toBe('/courses/1');
    expect(root.querySelector('[role="status"]')!.textContent!.trim()).toBe('2 cursos encontrados.');
  });

  it('curso no formato antigo da API (sem alunos, nível e categoria) ainda mostra nome e preço', () => {
    const { fixture, root } = setup();
    const legacy = { id: 9, name: 'Angular: CLI', description: 'd', price: 12.99, rating: 3, duration: 120, code: 'XLF-1212', releaseDate: null, imageUrl: '/a.png' };
    service.search.mockReturnValue(of(page([legacy as unknown as Course])));
    fixture.componentInstance.retry();
    fixture.detectChanges();
    const card = root.querySelector('app-course-card')!.textContent!;
    expect(card).toContain('Angular: CLI');
    expect(card).toMatch(/12[.,]99/);
    expect(card).toContain('Seja o primeiro aluno');
  });

  it('categoria escolhida vai para a consulta e para a URL, com estado anunciado', () => {
    const { fixture, root, navigate } = setup();
    const design = Array.from(root.querySelectorAll<HTMLButtonElement>('.mb-chip')).find(chip => chip.textContent!.includes('Design'))!;
    design.click();
    fixture.detectChanges();
    expect(service.search).toHaveBeenLastCalledWith('', 1, CATALOG_PAGE_SIZE, { category: 'design', level: null, sort: null });
    expect(design.getAttribute('aria-pressed')).toBe('true');
    expect(navigate).toHaveBeenLastCalledWith([], expect.objectContaining({ replaceUrl: true, queryParams: expect.objectContaining({ categoria: 'design' }) }));
  });

  it('lê os filtros da URL ao abrir (link compartilhado e botão Voltar)', () => {
    setup({ q: 'excel', categoria: 'dados', nivel: 'avancado', ordem: 'menor-preco', pagina: '2' });
    expect(service.search).toHaveBeenCalledWith('excel', 2, CATALOG_PAGE_SIZE, { category: 'dados', level: 'avancado', sort: 'menor-preco' });
  });

  it('valores inválidos na URL são ignorados', () => {
    setup({ nivel: 'mestre', ordem: 'aleatorio' });
    expect(service.search).toHaveBeenCalledWith('', 1, CATALOG_PAGE_SIZE, { category: null, level: null, sort: null });
  });

  it('busca só depois da pausa na digitação e volta para a página 1', () => {
    vi.useFakeTimers();
    const { fixture } = setup();
    fixture.componentInstance.searchText = 'planilhas';
    fixture.componentInstance.onSearch('planilhas');
    vi.advanceTimersByTime(CATALOG_DEBOUNCE_MS - 1);
    expect(service.search).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(service.search).toHaveBeenLastCalledWith('planilhas', 1, CATALOG_PAGE_SIZE, expect.any(Object));
  });

  it('sem resultado: aviso e botão para limpar os filtros', () => {
    const { fixture, root } = setup();
    service.search.mockReturnValue(of(page([])));
    fixture.componentInstance.selectCategory('design');
    fixture.detectChanges();
    expect(root.textContent).toContain('Nenhum curso com esses filtros.');
    root.querySelector<HTMLButtonElement>('.text-center button')!.click();
    expect(service.search).toHaveBeenLastCalledWith('', 1, CATALOG_PAGE_SIZE, { category: null, level: null, sort: null });
  });

  it('falha de conexão: aviso com Tentar de novo', () => {
    const { fixture, root } = setup();
    service.search.mockReturnValue(throwError(() => new Error('offline')));
    fixture.componentInstance.retry();
    fixture.detectChanges();
    expect(root.querySelector('[role="alert"]')!.textContent).toContain('Não foi possível carregar os cursos');
  });

  it('equipe vê o atalho Gerenciar cursos; visitante não', () => {
    const { root } = setup();
    expect(root.querySelector('a[href="/course/manage"]')).toBeNull();
    TestBed.inject(AuthService).user.set({ id: 1, username: 'e', name: 'E', email: 'e@x.test', role: 'editor', active: true, demo: false });
    const fixture = TestBed.createComponent(CatalogComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('a[href="/course/manage"]')).not.toBeNull();
  });
});
