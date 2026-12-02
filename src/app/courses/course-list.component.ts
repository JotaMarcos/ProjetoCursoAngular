import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';

import { catchError, debounceTime, distinctUntilChanged, map, of, Subject, Subscription, switchMap, tap } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { Course, CoursePage } from './course';
import { CourseService } from './course.service';

/** Espera após a última tecla antes de consultar a API: evita uma requisição por letra. */
export const SEARCH_DEBOUNCE_MS = 300;
export const PAGE_SIZE = 12;

@Component({
  templateUrl: './course-list.component.html',
  styleUrls: ['./course-list.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CourseListComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly courseService = inject(CourseService);

  private readonly typing$ = new Subject<string>();
  private readonly requests$ = new Subject<{ text: string; page: number }>();
  private readonly subscriptions = new Subscription();

  searchText = '';
  /** Texto da última busca enviada à API (o campo pode estar à frente durante o debounce). */
  activeText = '';
  result: CoursePage = { items: [], total: 0, page: 1, pageSize: PAGE_SIZE };
  loading = true;
  loadError = '';
  errorMessage = '';
  message = '';

  ngOnInit(): void {
    this.subscriptions.add(this.typing$.pipe(
      debounceTime(SEARCH_DEBOUNCE_MS),
      map(text => text.trim()),
      distinctUntilChanged()
    ).subscribe(text => this.load(text, 1)));

    // switchMap descarta a resposta de uma busca antiga que chegue depois da mais nova.
    this.subscriptions.add(this.requests$.pipe(
      tap(() => {
        this.loading = true;
        this.loadError = '';
      }),
      switchMap(({ text, page }) => this.courseService.search(text, page, PAGE_SIZE).pipe(
        catchError(() => {
          this.loadError = 'Não foi possível carregar os cursos. Verifique a conexão e tente de novo.';
          return of(null);
        })
      ))
    ).subscribe(result => {
      this.loading = false;
      if (!result) {
        return;
      }
      // Excluir o último curso de uma página volta para a anterior, em vez de mostrar uma página vazia.
      if (result.items.length === 0 && result.total > 0 && result.page > 1) {
        this.load(this.activeText, Math.ceil(result.total / result.pageSize));
        return;
      }
      this.result = result;
    }));

    this.load('', 1);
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

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.result.page) {
      this.load(this.activeText, page);
    }
  }

  retry(): void {
    this.load(this.activeText, this.result.page);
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
    const found = total === 1 ? '1 curso encontrado' : `${total} cursos encontrados`;
    if (total === 0) {
      return this.activeText ? `Nenhum curso encontrado para "${this.activeText}".` : 'Nenhum curso cadastrado.';
    }
    return this.totalPages > 1 ? `${found}. Página ${this.result.page} de ${this.totalPages}.` : `${found}.`;
  }

  confirmDelete(course: Course): void {
    if (window.confirm(`Excluir o curso "${course.name}"? Esta ação não pode ser desfeita.`)) {
      this.deleteById(course);
    }
  }

  deleteById(course: Course): void {
    this.errorMessage = '';
    this.message = '';
    this.courseService.deleteById(course.id).subscribe({
      next: () => {
        this.message = `Curso "${course.name}" excluído.`;
        this.load(this.activeText, this.result.page);
      },
      error: (error: HttpErrorResponse) => this.errorMessage = error.error?.error ?? 'Não foi possível excluir o curso.'
    });
  }

  trackById(_index: number, course: Course): number {
    return course.id;
  }

  private load(text: string, page: number): void {
    this.activeText = text;
    this.requests$.next({ text, page });
  }
}
