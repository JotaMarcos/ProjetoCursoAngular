import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';

import { durationLabel, Enrollment } from './course';
import { EnrollmentService } from './enrollment.service';

/** Quanto cada "Registrar avanço" soma: passos grandes e fáceis de entender. */
export const PROGRESS_STEP = 10;

type Tab = 'andamento' | 'concluidos';

@Component({
  templateUrl: './my-courses.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class MyCoursesComponent implements OnInit {
  private readonly enrollmentService = inject(EnrollmentService);

  readonly durationLabel = durationLabel;
  readonly step = PROGRESS_STEP;

  enrollments: Enrollment[] = [];
  tab: Tab = 'andamento';
  loading = true;
  loadError = '';
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.loadError = '';
    this.enrollmentService.mine().subscribe({
      next: enrollments => {
        this.loading = false;
        this.enrollments = enrollments;
      },
      error: () => {
        this.loading = false;
        this.loadError = 'Não foi possível carregar os seus cursos. Tente de novo.';
      }
    });
  }

  get inProgress(): Enrollment[] {
    return this.enrollments.filter(item => item.progress < 100);
  }

  get completed(): Enrollment[] {
    return this.enrollments.filter(item => item.progress >= 100);
  }

  get visible(): Enrollment[] {
    return this.tab === 'andamento' ? this.inProgress : this.completed;
  }

  advance(enrollment: Enrollment): void {
    this.setProgress(enrollment, Math.min(100, enrollment.progress + PROGRESS_STEP));
  }

  complete(enrollment: Enrollment): void {
    this.setProgress(enrollment, 100);
  }

  restart(enrollment: Enrollment): void {
    this.setProgress(enrollment, 0);
  }

  cancel(enrollment: Enrollment): void {
    if (!window.confirm(`Cancelar a matrícula em "${enrollment.course.name}"? O progresso será perdido.`)) {
      return;
    }
    this.clearMessages();
    this.enrollmentService.cancel(enrollment.course.id).subscribe({
      next: () => {
        this.enrollments = this.enrollments.filter(item => item !== enrollment);
        this.message = `Matrícula em "${enrollment.course.name}" cancelada.`;
      },
      error: (error: HttpErrorResponse) => this.errorMessage = error.error?.error ?? 'Não foi possível cancelar a matrícula.'
    });
  }

  private setProgress(enrollment: Enrollment, progress: number): void {
    this.clearMessages();
    this.enrollmentService.updateProgress(enrollment.course.id, progress).subscribe({
      next: updated => {
        this.enrollments = this.enrollments.map(item => (item === enrollment ? updated : item));
        this.message = progress >= 100
          ? `Parabéns! Você concluiu "${updated.course.name}".`
          : `"${updated.course.name}": ${updated.progress}% concluído.`;
      },
      error: (error: HttpErrorResponse) => this.errorMessage = error.error?.error ?? 'Não foi possível salvar o progresso.'
    });
  }

  private clearMessages(): void {
    this.message = '';
    this.errorMessage = '';
  }
}
