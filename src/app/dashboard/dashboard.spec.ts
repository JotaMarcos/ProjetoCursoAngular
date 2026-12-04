import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { of, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { Course } from '../courses/course';
import { AdminDashboardComponent } from './admin-dashboard.component';
import { activityText, AdminDashboard, LearningSummary } from './dashboard';
import { DashboardModule } from './dashboard.module';
import { DashboardService } from './dashboard.service';
import { StudentDashboardComponent } from './student-dashboard.component';

const admin: AdminDashboard = {
  period: { days: 30, from: '2026-11-04', to: '2026-12-03' },
  totals: { students: 120, staff: 3, courses: 16, enrollments: 300, completions: 75, completionRate: 25 },
  inPeriod: { newStudents: 12, newEnrollments: 40, newCompletions: 9 },
  daily: [
    { date: '2026-12-02', signups: 1, enrollments: 4, completions: 0 },
    { date: '2026-12-03', signups: 2, enrollments: 6, completions: 1 }
  ],
  byCategory: [
    { slug: 'dados', name: 'Dados e análise', courses: 2, enrollments: 80 },
    { slug: 'design', name: 'Design', courses: 1, enrollments: 0 }
  ],
  topCourses: [{ id: 1, name: 'Finanças pessoais sem complicação', students: 50, completed: 25, completionRate: 50 }],
  recentActivity: [{ at: '2026-12-03T12:00:00Z', actor: 'master-bareh-admin', action: 'create', entity: 'course', entityId: 9, label: 'Excel essencial' }]
};

const setup = <T>(component: Type<T>, service: Partial<Record<keyof DashboardService, unknown>>) => {
  TestBed.configureTestingModule({
    imports: [DashboardModule],
    providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting(), { provide: DashboardService, useValue: service }]
  });
  TestBed.inject(AuthService).user.set({ id: 3, username: 'maria', name: 'Maria Souza', email: 'm@x.test', role: 'student', active: true, demo: false });
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return { fixture, root: fixture.nativeElement as HTMLElement };
};

describe('AdminDashboardComponent', () => {
  it('indicadores, gráfico, categorias com matrícula, cursos e atividade', () => {
    const { root } = setup(AdminDashboardComponent, { admin: vi.fn(() => of(admin)) });
    const stats = Array.from(root.querySelectorAll('.mb-stat')).map(item => Array.from(item.children).map(child => child.textContent!.trim()));
    expect(stats[0]).toEqual(['Alunos', '120', '+12 em 30 dias']);
    expect(stats[2]![1]).toBe('25%');
    expect(root.querySelector('app-column-chart .mb-chart-readout')!.textContent).toContain('6 matrículas');
    // Categoria sem matrícula fica fora das barras.
    expect(root.querySelector('#por-categoria')!.parentElement!.querySelectorAll('li')).toHaveLength(1);
    expect(root.textContent).toContain('50% concluíram');
    expect(root.textContent).toContain('master-bareh-admin criou o curso Excel essencial');
  });

  it('categoria e curso das barras levam à vitrine filtrada e à página do curso', () => {
    const { root } = setup(AdminDashboardComponent, { admin: vi.fn(() => of(admin)) });
    const hrefs = Array.from(root.querySelectorAll<HTMLAnchorElement>('app-bar-list a')).map(link => link.getAttribute('href'));
    expect(hrefs).toEqual(['/courses?categoria=dados', '/courses/1']);
  });

  it('trocar o período consulta de novo e marca o botão; trocar a série não consulta', () => {
    const service = { admin: vi.fn(() => of(admin)) };
    const { fixture, root } = setup(AdminDashboardComponent, service);
    const button = Array.from(root.querySelectorAll<HTMLButtonElement>('[aria-label="Período do painel"] button')).find(item => item.textContent!.includes('7 dias'))!;
    button.click();
    fixture.detectChanges();
    expect(service.admin).toHaveBeenLastCalledWith(7);
    expect(button.getAttribute('aria-pressed')).toBe('true');

    fixture.componentInstance.series = 'signups';
    fixture.detectChanges();
    expect(service.admin).toHaveBeenCalledTimes(2);
    expect(root.querySelector('#evolucao')!.textContent).toContain('Novos alunos por dia');
    expect(root.querySelector('.mb-chart-readout')!.textContent).toContain('2 novos alunos');
  });

  it('falha: aviso com Tentar de novo', () => {
    const { root } = setup(AdminDashboardComponent, { admin: vi.fn(() => throwError(() => new Error('x'))) });
    expect(root.querySelector('[role="alert"]')!.textContent).toContain('Não foi possível carregar o painel');
  });
});

describe('StudentDashboardComponent', () => {
  const course = (id: number) => Object.assign(new Course(), { id, name: `Curso ${id}`, imageUrl: '/x.svg', price: 0, rating: 4.5, level: 'iniciante' });

  it('saudação pelo primeiro nome, números, continue de onde parou e sugestões', () => {
    const summary: LearningSummary = {
      inProgress: 2, completed: 1, averageProgress: 45,
      continueWith: { course: course(1), progress: 35, enrolledAt: '2026-12-01T10:00:00Z', completedAt: null },
      recommendations: [course(2), course(3)]
    };
    const { root } = setup(StudentDashboardComponent, { summary: vi.fn(() => of(summary)) });
    expect(root.querySelector('h1')!.textContent).toContain('Olá, Maria!');
    expect(root.textContent).toContain('Continue de onde parou.');
    expect(root.querySelector('#continuar')!.parentElement!.textContent).toContain('Curso 1');
    // "Continuar" abre o próprio curso, não a lista de Meus cursos.
    const resume = root.querySelector<HTMLAnchorElement>('#continuar')!.closest('.card-body')!.querySelector<HTMLAnchorElement>('a.btn-primary')!;
    expect(resume.getAttribute('href')).toBe('/courses/1');
    expect(resume.textContent!.replace(/\s+/g, ' ').trim()).toBe('Continuar Curso 1');
    expect(root.querySelectorAll('app-course-card')).toHaveLength(2);
    expect(root.querySelector('app-course-card h3')).not.toBeNull();
  });

  it('sem matrícula: convite para o primeiro curso, sem o bloco de continuar', () => {
    const summary: LearningSummary = { inProgress: 0, completed: 0, averageProgress: 0, continueWith: null, recommendations: [course(2)] };
    const { root } = setup(StudentDashboardComponent, { summary: vi.fn(() => of(summary)) });
    expect(root.textContent).toContain('Escolha o primeiro curso');
    expect(root.querySelector('#continuar')).toBeNull();
  });
});

describe('activityText', () => {
  it('sem autor, o sistema; sem rótulo, o id', () => {
    expect(activityText({ at: '', actor: null, action: 'update', entity: 'user', entityId: 4, label: null })).toBe('O sistema alterou o usuário #4');
  });
});
