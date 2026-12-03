import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { catchError, debounceTime, distinctUntilChanged, map, Observable, of, Subject, Subscription, switchMap, tap } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import {
  Category,
  Course,
  CourseFilters,
  CoursePage,
  durationLabel,
  Level,
  LEVELS,
  levelLabel,
  Sort,
  sortLabel,
  studentsLabel
} from './course';
import { CourseService } from './course.service';

export const CATALOG_PAGE_SIZE = 12;
export const CATALOG_DEBOUNCE_MS = 300;

interface Request {
  text: string;
  page: number;
  filters: CourseFilters;
}

/**
 * Vitrine pública: busca, categorias, nível e ordem. Os filtros ficam na URL
 * (?q=&categoria=&nivel=&ordem=&pagina=): o botão Voltar e o link compartilhado funcionam.
 */
@Component({
  templateUrl: './catalog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CatalogComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly levels = LEVELS;
  readonly sorts: Sort[] = ['populares', 'avaliacao', 'recentes', 'menor-preco', 'nome'];
  readonly levelLabel = levelLabel;
  readonly sortLabel = sortLabel;
  readonly durationLabel = durationLabel;
  readonly studentsLabel = studentsLabel;
  readonly categories$: Observable<Category[]> = this.courseService.categories().pipe(catchError(() => of([])));

  private readonly typing$ = new Subject<string>();
  private readonly requests$ = new Subject<Request>();
  private readonly subscriptions = new Subscription();

  searchText = '';
  category: string | null = null;
  level: Level | null = null;
  sort: Sort | null = null;
  result: CoursePage = { items: [], total: 0, page: 1, pageSize: CATALOG_PAGE_SIZE };
  loading = true;
  loadError = '';

  ngOnInit(): void {
    const query = this.route.snapshot.queryParamMap;
    this.searchText = query.get('q') ?? '';
    this.category = query.get('categoria');
    this.level = LEVELS.includes(query.get('nivel') as Level) ? query.get('nivel') as Level : null;
    this.sort = this.sorts.includes(query.get('ordem') as Sort) ? query.get('ordem') as Sort : null;
    const page = Math.max(1, Number(query.get('pagina')) || 1);

    this.subscriptions.add(this.typing$.pipe(
      debounceTime(CATALOG_DEBOUNCE_MS),
      map(text => text.trim()),
      distinctUntilChanged()
    ).subscribe(() => this.load(1)));

    // switchMap descarta a resposta de uma consulta antiga que chegue depois da mais nova.
    this.subscriptions.add(this.requests$.pipe(
      tap(() => {
        this.loading = true;
        this.loadError = '';
      }),
      switchMap(({ text, page: requested, filters }) => this.courseService.search(text, requested, CATALOG_PAGE_SIZE, filters).pipe(
        catchError(() => {
          this.loadError = 'Não foi possível carregar os cursos. Verifique a conexão e tente de novo.';
          return of(null);
        })
      ))
    ).subscribe(result => {
      this.loading = false;
      if (result) {
        this.result = result;
      }
    }));

    this.load(page);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  onSearch(text: string): void {
    this.typing$.next(text ?? '');
  }

  clearSearch(): void {
    this.searchText = '';
    this.typing$.next('');
  }

  selectCategory(slug: string | null): void {
    this.category = slug;
    this.load(1);
  }

  onFilterChange(): void {
    this.load(1);
  }

  clearFilters(): void {
    this.searchText = '';
    this.category = null;
    this.level = null;
    this.sort = null;
    this.load(1);
  }

  get hasFilters(): boolean {
    return Boolean(this.searchText.trim() || this.category || this.level || this.sort);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.result.page) {
      this.load(page);
    }
  }

  retry(): void {
    this.load(this.result.page);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.result.total / this.result.pageSize));
  }

  /** Até 5 números de página em volta da atual. */
  get pages(): number[] {
    const first = Math.max(1, Math.min(this.result.page - 2, this.totalPages - 4));
    const last = Math.min(this.totalPages, first + 4);
    return Array.from({ length: last - first + 1 }, (_, index) => first + index);
  }

  /** Lido pelo leitor de tela a cada mudança (região aria-live). */
  get statusMessage(): string {
    if (this.loading) {
      return 'Carregando cursos...';
    }
    if (this.loadError) {
      return '';
    }
    const total = this.result.total;
    if (total === 0) {
      return 'Nenhum curso encontrado com esses filtros.';
    }
    const found = total === 1 ? '1 curso encontrado' : `${total} cursos encontrados`;
    return this.totalPages > 1 ? `${found}. Página ${this.result.page} de ${this.totalPages}.` : `${found}.`;
  }

  trackById(_index: number, course: Course): number {
    return course.id;
  }

  private load(page: number): void {
    const text = this.searchText.trim();
    const filters: CourseFilters = { category: this.category, level: this.level, sort: this.sort };
    // A URL acompanha o estado sem criar uma entrada de histórico por tecla.
    void this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl: true,
      queryParams: {
        q: text || null,
        categoria: this.category,
        nivel: this.level,
        ordem: this.sort,
        pagina: page > 1 ? page : null
      }
    });
    this.requests$.next({ text, page, filters });
  }
}
