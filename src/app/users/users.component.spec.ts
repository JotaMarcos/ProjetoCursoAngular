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
    { id: 1, username: 'master-bareh-admin', name: 'Admin', email: 'admin@cursos.test', role: 'admin', active: true, demo: false },
    { id: 2, username: 'editora', name: 'Editora', email: 'editor@cursos.test', role: 'editor', active: true, demo: false },
    { id: 3, username: 'aluno-master-bareh', name: 'Aluno de demonstração', email: 'aluno-master-bareh@demo.invalid', role: 'student', active: true, demo: true }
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

  it('lista os usuários; na própria linha não há como se desativar nem trocar o perfil', () => {
    const { element } = setup();
    const rows = Array.from(element.querySelectorAll('tbody tr'));
    expect(rows.map(row => row.querySelector('td')!.textContent!.replace(/\s+/g, ' ').trim()))
      .toEqual(['Admin você@master-bareh-admin', 'Editora @editora', 'Aluno de demonstração demonstração@aluno-master-bareh']);
    expect(rows[0]!.textContent).not.toContain('Desativar');
    expect(rows[0]!.querySelector('select')).toBeNull();
    expect(rows[1]!.textContent).toContain('Desativar');
    expect(rows[1]!.querySelector('select')).not.toBeNull();
  });

  it('conta demo: sem troca de perfil nem de senha', () => {
    const row = setup().element.querySelectorAll('tbody tr')[2]!;
    expect(row.querySelector('select')).toBeNull();
    expect(row.textContent).not.toContain('Redefinir senha');
  });

  it('trocar o perfil envia PATCH com o novo perfil', () => {
    const { fixture, http } = setup();
    fixture.componentInstance.changeRole(users[1]!, 'student');
    expect(http.expectOne('/api/users/2').request.body).toEqual({ role: 'student' });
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
    fixture.componentInstance.newUser = { name: 'Outra', username: 'outra', email: 'editor@cursos.test', password: 'senha-nova-12345', role: 'editor' };
    fixture.componentInstance.create({ resetForm: () => undefined } as never);
    http.expectOne('/api/users').flush({ error: 'Já existe um usuário com este e-mail.' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')!.textContent).toContain('Já existe um usuário com este e-mail.');
  });
});
