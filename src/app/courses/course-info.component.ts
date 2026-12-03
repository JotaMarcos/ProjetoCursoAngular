import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Course, LEVELS, levelLabel } from './course';
import { CourseService } from './course.service';

/** Mesmos limites validados pela API (course-schemas.ts) e pelo banco. */
export const COURSE_LIMITS = {
  name: 120,
  description: 2000,
  code: 20,
  price: 100000,
  duration: 100000,
  rating: 5,
  imageUrl: 300
} as const;

@Component({
  templateUrl: './course-info.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CourseInfoComponent implements OnInit {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);

  readonly limits = COURSE_LIMITS;
  readonly levels = LEVELS;
  readonly levelLabel = levelLabel;
  readonly categories$ = this.courseService.categories();
  // Atribuído no ngOnInit: vazio no cadastro, ou vindo da API na edição.
  course!: Course;
  errors: string[] = [];
  loadError = '';
  saving = false;

  get isNew(): boolean {
    return !this.course?.id;
  }

  ngOnInit(): void {
    const id = this.activatedRoute.snapshot.paramMap.get('id');

    // Sem id na rota (/course/new): formulário vazio para cadastro.
    if (!id) {
      this.course = Object.assign(new Course(), { categoryId: null });
      return;
    }

    this.courseService.retrieveById(Number(id)).subscribe({
      next: course => this.course = { ...course, categoryId: course.category?.id ?? null },
      error: (error: HttpErrorResponse) =>
        this.loadError = error.status === 404 ? 'Curso não encontrado. Ele pode ter sido excluído.' : 'Não foi possível carregar o curso.'
    });
  }

  save(): void {
    if (this.saving) {
      return;
    }
    this.errors = [];
    this.saving = true;
    this.courseService.save(this.course).subscribe({
      next: () => this.router.navigate(['/course/manage']),
      // A API devolve "errors" (validação, um item por campo) ou "error" (permissão, código repetido).
      error: (error: HttpErrorResponse) => {
        this.saving = false;
        this.errors = error.error?.errors ?? [error.error?.error ?? 'Não foi possível salvar o curso. Tente de novo.'];
      }
    });
  }
}
