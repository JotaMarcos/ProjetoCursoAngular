import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { of, throwError } from 'rxjs';

import { Course } from './course';
import { CourseInfoComponent } from './course-info.component';
import { CourseModule } from './course.module';
import { CourseService } from './course.service';

describe('CourseInfoComponent', () => {
  let courseService: { retrieveById: ReturnType<typeof vi.fn>; save: ReturnType<typeof vi.fn>; categories: ReturnType<typeof vi.fn> };

  const setup = (id: string | null, retrieve = of({ id: 2, name: 'Angular: Forms', imageUrl: '/a.png' } as Course)) => {
    courseService = {
      retrieveById: vi.fn(() => retrieve),
      save: vi.fn((course: Course) => of({ ...course, id: course.id ?? 6 })),
      categories: vi.fn(() => of([{ id: 1, slug: 'desenvolvimento', name: 'Desenvolvimento', icon: 'fa-code', courseCount: 7 }]))
    };

    TestBed.configureTestingModule({
      imports: [CourseModule],
      providers: [
        provideRouter([]),
        { provide: CourseService, useValue: courseService },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } }
      ]
    });

    const fixture = TestBed.createComponent(CourseInfoComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('em /course/new abre o formulário vazio sem consultar a API', () => {
    const fixture = setup(null);

    expect(courseService.retrieveById).not.toHaveBeenCalled();
    expect(fixture.componentInstance.course.id).toBeUndefined();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Cadastrar curso');
  });

  it('todo campo tem rótulo associado', () => {
    const fixture = setup(null);
    const root: HTMLElement = fixture.nativeElement;
    const fields = Array.from(root.querySelectorAll('input, textarea, select'));
    expect(fields.length).toBe(12);
    for (const field of fields) {
      expect(root.querySelector(`label[for="${field.id}"]`), field.id).not.toBeNull();
    }
  });

  it('em /course/info/:id carrega o curso para edição', () => {
    const fixture = setup('2');

    expect(courseService.retrieveById).toHaveBeenCalledWith(2);
    expect(fixture.componentInstance.course.name).toBe('Angular: Forms');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Editar curso');
  });

  it('curso inexistente mostra o aviso em vez do formulário', () => {
    const fixture = setup('99', throwError(() => ({ status: 404 })));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Curso não encontrado');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('salvar um novo curso volta para a lista', () => {
    const fixture = setup(null);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance.course = { name: 'Novo', description: 'd', price: 1, rating: 3 } as Course;
    fixture.componentInstance.save();

    expect(courseService.save).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/course/manage']);
  });

  it('erros de validação da API aparecem um por item', () => {
    const fixture = setup(null);
    courseService.save.mockReturnValue(throwError(() => ({ error: { errors: ['Campo "name": obrigatório', 'Campo "price": inválido'] } })));

    fixture.componentInstance.save();
    fixture.detectChanges();

    const root: HTMLElement = fixture.nativeElement;
    const items = Array.from(root.querySelectorAll('[role="alert"] li')).map(item => item.textContent.trim());
    expect(items).toEqual(['Campo "name": obrigatório', 'Campo "price": inválido']);
    expect(fixture.componentInstance.saving).toBe(false);
  });
});
