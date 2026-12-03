import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { of } from 'rxjs';

import { Course, Enrollment } from './course';
import { CourseModule } from './course.module';
import { EnrollmentService } from './enrollment.service';
import { MyCoursesComponent, PROGRESS_STEP } from './my-courses.component';

const enrollment = (id: number, progress: number): Enrollment => ({
  course: Object.assign(new Course(), { id, name: `Curso ${id}`, imageUrl: '/x.svg', duration: 60, instructor: 'Equipe' }),
  progress,
  enrolledAt: '2026-12-01T10:00:00Z',
  completedAt: progress === 100 ? '2026-12-02T10:00:00Z' : null
});

describe('MyCoursesComponent', () => {
  let service: { mine: ReturnType<typeof vi.fn>; updateProgress: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn> };

  const setup = (items: Enrollment[]) => {
    service = {
      mine: vi.fn(() => of(items)),
      updateProgress: vi.fn((id: number, progress: number) => of(enrollment(id, progress))),
      cancel: vi.fn(() => of(undefined))
    };
    TestBed.configureTestingModule({
      imports: [CourseModule],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting(), { provide: EnrollmentService, useValue: service }]
    });
    const fixture = TestBed.createComponent(MyCoursesComponent);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  };

  it('sem matrículas: convite para escolher um curso', () => {
    const { root } = setup([]);
    expect(root.textContent).toContain('Você ainda não se matriculou');
    expect(root.querySelector('a[href="/courses"]')).not.toBeNull();
  });

  it('separa em andamento e concluídos, com barra de progresso acessível', () => {
    const { fixture, root } = setup([enrollment(1, 30), enrollment(2, 100)]);
    expect(root.textContent).toContain('Em andamento (1)');
    expect(root.textContent).toContain('Concluídos (1)');
    const bar = root.querySelector('[role="progressbar"]')!;
    expect(bar.getAttribute('aria-valuenow')).toBe('30');
    expect(bar.getAttribute('aria-label')).toBe('Progresso em Curso 1');

    fixture.componentInstance.tab = 'concluidos';
    fixture.detectChanges();
    expect(root.textContent).toContain('Concluído em 02/12/2026');
    expect(root.textContent).toContain('Fazer de novo');
  });

  it('registrar avanço soma o passo; concluir manda 100 e parabeniza', () => {
    const { fixture, root } = setup([enrollment(1, 30)]);
    fixture.componentInstance.advance(fixture.componentInstance.enrollments[0]!);
    expect(service.updateProgress).toHaveBeenLastCalledWith(1, 30 + PROGRESS_STEP);
    fixture.componentInstance.complete(fixture.componentInstance.enrollments[0]!);
    fixture.detectChanges();
    expect(service.updateProgress).toHaveBeenLastCalledWith(1, 100);
    expect(root.querySelector('[role="status"]')!.textContent).toContain('Parabéns! Você concluiu "Curso 1"');
  });

  it('cancelar pede confirmação', () => {
    const { fixture } = setup([enrollment(1, 30)]);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fixture.componentInstance.cancel(fixture.componentInstance.enrollments[0]!);
    expect(service.cancel).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fixture.componentInstance.cancel(fixture.componentInstance.enrollments[0]!);
    expect(service.cancel).toHaveBeenCalledWith(1);
    expect(fixture.componentInstance.enrollments).toEqual([]);
    confirm.mockRestore();
  });
});
