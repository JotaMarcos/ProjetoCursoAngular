import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import { User } from '../auth/user';
import { UsersComponent } from './users.component';
import { UsersModule } from './users.module';

describe('UsersComponent', () => {
  const users: User[] = [
    { id: 1, email: 'admin@cursos.test', role: 'admin', active: true },
    { id: 2, email: 'editor@cursos.test', role: 'editor', active: true }
  ];

  const setup = () => {
    TestBed.configureTestingModule({
      imports: [UsersModule],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()]
    });
    TestBed.inject(AuthService).user.set(users[0]);
    const fixture = TestBed.createComponent(UsersComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/users').flush(users);
    fixture.detectChanges();
    return { fixture, http, element: fixture.nativeElement as HTMLElement };
  };

  it('lista os usuários; na própria linha não há como se desativar ou rebaixar', () => {
    const { element } = setup();
    const rows = Array.from(element.querySelectorAll('tbody tr'));
    expect(rows.map(row => row.querySelector('td')!.textContent!.trim())).toEqual(['admin@cursos.test você', 'editor@cursos.test']);
    expect(rows[0]!.textContent).not.toContain('Desativar');
    expect(rows[1]!.textContent).toContain('Desativar');
    expect(rows[1]!.textContent).toContain('Tornar administrador');
  });

  it('desativar envia PATCH, avisa que as sessões foram encerradas e recarrega', () => {
    const { fixture, http, element } = setup();
    fixture.componentInstance.toggleActive(users[1]!);
    const request = http.expectOne('/api/users/2');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ active: false });
    request.flush({ ...users[1], active: false });
    http.expectOne('/api/users').flush(users);
    fixture.detectChanges();
    expect(element.querySelector('[role="status"]')!.textContent).toContain('sessões abertas foram encerradas');
  });

  it('erro da API aparece como alerta', () => {
    const { fixture, http, element } = setup();
    fixture.componentInstance.newUser = { email: 'editor@cursos.test', password: 'senha-nova-12345', role: 'editor' };
    fixture.componentInstance.create({ resetForm: () => undefined } as never);
    http.expectOne('/api/users').flush({ error: 'Já existe um usuário com este e-mail.' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')!.textContent).toContain('Já existe um usuário com este e-mail.');
  });
});
