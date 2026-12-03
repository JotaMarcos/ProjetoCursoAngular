import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { NgForm } from '@angular/forms';

import { AuthService } from '../auth/auth.service';
import { PASSWORD_MIN_LENGTH, Registration, Role, roleLabel, User, USERNAME_PATTERN } from '../auth/user';
import { UserChanges, UserService } from './user.service';

type NewUserForm = Registration & { role: Role };
const emptyUser = (): NewUserForm => ({ name: '', username: '', email: '', password: '', role: 'editor' });

@Component({
  templateUrl: './users.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  readonly auth = inject(AuthService);

  readonly roleLabel = roleLabel;
  readonly passwordMinLength = PASSWORD_MIN_LENGTH;
  readonly usernamePattern = USERNAME_PATTERN;
  readonly roles: Role[] = ['student', 'editor', 'admin'];

  users: User[] = [];
  newUser = emptyUser();
  resettingId: number | null = null;
  newPassword = '';
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.userService.list().subscribe({
      next: users => this.users = users,
      error: error => this.showError(error)
    });
  }

  create(form: NgForm): void {
    this.userService.create(this.newUser).subscribe({
      next: user => {
        this.showMessage(`Usuário ${user.username} criado como ${roleLabel(user.role)}.`);
        this.newUser = emptyUser();
        form.resetForm(this.newUser);
        this.load();
      },
      error: error => this.showError(error)
    });
  }

  toggleActive(user: User): void {
    this.change(user, { active: !user.active }, user.active ? 'desativado; as sessões abertas foram encerradas' : 'reativado');
  }

  changeRole(user: User, role: Role): void {
    if (role !== user.role) {
      this.change(user, { role }, `agora é ${roleLabel(role)}`);
    }
  }

  startReset(user: User): void {
    this.resettingId = user.id;
    this.newPassword = '';
  }

  saveReset(user: User): void {
    this.change(user, { password: this.newPassword }, 'teve a senha redefinida; as sessões abertas foram encerradas', () => this.resettingId = null);
  }

  isSelf(user: User): boolean {
    return user.id === this.auth.user()?.id;
  }

  private change(user: User, changes: UserChanges, description: string, done?: () => void): void {
    this.userService.update(user.id, changes).subscribe({
      next: updated => {
        this.showMessage(`${updated.username} ${description}.`);
        done?.();
        this.load();
      },
      error: error => this.showError(error)
    });
  }

  private showMessage(text: string): void {
    this.errorMessage = '';
    this.message = text;
  }

  private showError(error: HttpErrorResponse): void {
    this.message = '';
    const body = error.error;
    this.errorMessage = body?.errors?.join(' ') ?? body?.error ?? 'Não foi possível concluir a operação.';
  }
}
