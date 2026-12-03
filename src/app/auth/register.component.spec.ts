import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { AuthModule } from './auth.module';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [AuthModule],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } }
      ]
    });
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    return { fixture, navigate, http: TestBed.inject(HttpTestingController), element: fixture.nativeElement as HTMLElement };
  };

  it('todo campo tem rótulo e o autocomplete adequado', () => {
    const { element } = setup();
    for (const [id, autocomplete] of [['name', 'name'], ['email', 'email'], ['username', 'username'], ['new-password', 'new-password']]) {
      expect(element.querySelector(`label[for="${id}"]`), id).not.toBeNull();
      expect(element.querySelector(`#${id}`)!.getAttribute('autocomplete')).toBe(autocomplete);
    }
  });

  it('o nome de usuário acompanha o nome até a pessoa editá-lo', () => {
    const { fixture } = setup();
    const component = fixture.componentInstance;
    component.onNameChange('João da Silva');
    expect(component.data.username).toBe('joao-da-silva');
    component.onUsernameChange('Joao ');
    component.onNameChange('João Pedro');
    expect(component.data.username).toBe('joao');
  });

  it('conta quantos caracteres faltam na senha', () => {
    const { fixture, element } = setup();
    fixture.componentInstance.data.password = 'abc';
    fixture.detectChanges();
    expect(element.querySelector('#senha-ajuda')!.textContent).toContain('Faltam 9');
    fixture.componentInstance.data.password = 'uma frase longa';
    fixture.detectChanges();
    expect(element.querySelector('#senha-ajuda')!.textContent).toContain('Tamanho da senha ok');
  });

  it('cadastro certo entra e vai para os cursos', () => {
    const { fixture, http, navigate } = setup();
    const data = { name: 'Maria', username: 'maria', email: 'maria@outlook.com', password: 'senha-da-maria-1' };
    fixture.componentInstance.data = { ...data };
    fixture.componentInstance.submit();
    const request = http.expectOne('/api/auth/register');
    expect(request.request.body).toEqual(data);
    request.flush({ id: 3, ...data, role: 'student', active: true, demo: false });
    expect(navigate).toHaveBeenCalledWith('/courses');
  });

  it('erros de validação da API aparecem juntos no alerta', () => {
    const { fixture, http, element } = setup();
    fixture.componentInstance.submit();
    http.expectOne('/api/auth/register').flush(
      { errors: ['Campo "username": inválido.', 'Campo "password": curta.'] },
      { status: 400, statusText: 'Bad Request' }
    );
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')!.textContent).toContain('Campo "username": inválido. Campo "password": curta.');
  });
});
