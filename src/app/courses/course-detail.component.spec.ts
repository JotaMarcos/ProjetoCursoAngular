import { HttpErrorResponse, provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { Observable, of, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { Course, Enrollment, Lesson } from './course';
import { CourseDetailComponent } from './course-detail.component';
import { CourseModule } from './course.module';
import { CourseService } from './course.service';
import { EnrollmentService } from './enrollment.service';

const course = Object.assign(new Course(), {
  id: 5, name: 'Finanças pessoais sem complicação', headline: 'Orçamento e dívidas.', description: 'Monte um orçamento.',
  price: 29.9, rating: 4.8, code: 'MB-FIN-101', duration: 210, releaseDate: '2026-05-25', imageUrl: '/x.svg',
  level: 'iniciante', instructor: 'Equipe Master Bareh', category: { id: 8, slug: 'financas', name: 'Finanças' }, students: 0
});
const enrollment = (progress = 0): Enrollment => ({ course: { ...course, students: 1 }, progress, enrolledAt: '2026-12-03T10:00:00Z', completedAt: null });

describe('CourseDetailComponent', () => {
  let enrollments: { mine: ReturnType<typeof vi.fn>; enroll: ReturnType<typeof vi.fn> };

  const setup = async (loggedIn: boolean, retrieve: Observable<Course> = of(course), lessons = of<Lesson[]>([])) => {
    enrollments = { mine: vi.fn(() => of([])), enroll: vi.fn(() => of(enrollment())) };
    TestBed.configureTestingModule({
      imports: [CourseModule],
      providers: [
        provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting(),
        { provide: CourseService, useValue: { retrieveById: vi.fn(() => retrieve), lessons: vi.fn(() => lessons) } },
        { provide: EnrollmentService, useValue: enrollments },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } }
      ]
    });
    const auth = TestBed.inject(AuthService);
    auth.clear();
    if (loggedIn) {
      auth.user.set({ id: 3, username: 'maria', name: 'Maria', email: 'm@x.test', role: 'student', active: true, demo: false });
    }
    const fixture = TestBed.createComponent(CourseDetailComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  };

  it('mostra os detalhes do curso com um único h1 e a trilha até a categoria', async () => {
    const { root } = await setup(false);
    expect(root.querySelectorAll('h1')).toHaveLength(1);
    expect(root.querySelector('h1')!.textContent).toContain('Finanças pessoais sem complicação');
    expect(root.querySelector('.breadcrumb')!.textContent).toContain('Finanças');
    expect(root.textContent).toContain('3 h 30 min');
    expect(root.textContent).toContain('Iniciante');
    expect(root.textContent).toContain('A matrícula é gratuita nesta fase');
  });

  it('visitante vê "Entrar para se matricular", que volta para o curso depois do login', async () => {
    const { root } = await setup(false);
    const link = Array.from(root.querySelectorAll('a')).find(item => item.textContent!.includes('Entrar para se matricular'))!;
    expect(link.getAttribute('href')).toBe('/login?returnUrl=%2Fcourses%2F5');
    expect(enrollments.mine).not.toHaveBeenCalled();
  });

  it('aluno se matricula com um clique e recebe a confirmação', async () => {
    const { fixture, root } = await setup(true);
    const button = Array.from(root.querySelectorAll('button')).find(item => item.textContent!.includes('Matricular-se gratuitamente'))!;
    button.click();
    fixture.detectChanges();
    expect(enrollments.enroll).toHaveBeenCalledWith(5);
    expect(root.querySelector('[role="status"]')!.textContent).toContain('Matrícula feita');
    expect(root.textContent).toContain('Ir para Meus cursos');
    expect(root.textContent).toContain('1 aluno');
  });

  it('quem já está matriculado vê o progresso e o atalho para Meus cursos', async () => {
    enrollments = { mine: vi.fn(), enroll: vi.fn() };
    const { fixture, root } = await setup(true);
    fixture.componentInstance.enrollment = enrollment(40);
    fixture.detectChanges();
    expect(root.textContent).toContain('Você está matriculado (40% concluído)');
  });

  it('curso inexistente: aviso com link para a vitrine', async () => {
    const { root } = await setup(false, throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(root.querySelector('[role="alert"]')!.textContent).toContain('Curso não encontrado');
  });

  describe('curso do YouTube', () => {
    const youtube: Course = Object.assign(new Course(), {
      ...course, id: 9, name: 'Java do zero', price: 0, rating: null, code: null, instructor: 'DevDojo',
      source: { kind: 'youtube' as const, channel: 'DevDojo', channelUrl: 'https://www.youtube.com/@devdojo', playlistUrl: 'https://www.youtube.com/playlist?list=PL1', available: true }
    });
    const lessons: Lesson[] = [
      { position: 0, videoId: 'aaaaaaaaaaa', title: 'Instalando o Java', duration: 754 },
      { position: 1, videoId: 'bbbbbbbbbbb', title: 'Variáveis', duration: 3723 }
    ];

    it('dá o crédito ao canal, sem nota inventada, e abre as aulas sem pedir login', async () => {
      const { root } = await setup(false, of(youtube), of(lessons));
      const channel = root.querySelector<HTMLAnchorElement>('#autor a')!;
      expect(channel.href).toBe('https://www.youtube.com/@devdojo');
      expect(channel.rel).toBe('noopener');
      expect(root.querySelector('.mb-hero-stars')).toBeNull();
      expect(root.textContent).toContain('As aulas são abertas a todos');
      const iframe = root.querySelector('iframe')!;
      expect(iframe.src).toBe('https://www.youtube-nocookie.com/embed/aaaaaaaaaaa?rel=0');
      expect(iframe.title).toBe('Aula 1: Instalando o Java');
      // O player não pode navegar a página do site (sem allow-top-navigation).
      expect(iframe.getAttribute('sandbox')).not.toContain('allow-top-navigation');
      expect(iframe.getAttribute('sandbox')).toContain('allow-scripts');
      expect(root.textContent).toContain('12:34');
      expect(root.textContent).toContain('1:02:03');
    });

    it('escolher outra aula troca o vídeo e marca a aula atual', async () => {
      const { fixture, root } = await setup(false, of(youtube), of(lessons));
      const buttons = root.querySelectorAll<HTMLButtonElement>('.mb-lesson-button');
      buttons[1]!.click();
      fixture.detectChanges();
      expect(root.querySelector('iframe')!.src).toContain('/embed/bbbbbbbbbbb');
      expect(buttons[1]!.getAttribute('aria-current')).toBe('true');
      expect(buttons[0]!.getAttribute('aria-current')).toBeNull();
    });

    it('id de vídeo fora do formato do YouTube nunca vira endereço do player', async () => {
      const { root } = await setup(false, of(youtube), of([{ position: 0, videoId: 'javascript:alert(1)', title: 'x', duration: null }]));
      expect(root.querySelector('iframe')).toBeNull();
      expect(root.textContent).toContain('As aulas deste curso não estão disponíveis agora');
    });
  });
});
