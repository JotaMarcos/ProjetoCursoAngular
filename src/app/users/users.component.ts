import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { NgForm } from '@angular/forms';

import { AuthService } from '../auth/auth.service';
import { Role, roleLabel, User } from '../auth/user';
import { UserChanges, UserService } from './user.service';

/** Mesmo mínimo exigido pela API. */
export const PASSWORD_MIN_LENGTH = 12;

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

  users: User[] = [];
  newUser = { email: '', password: '', role: 'editor' as Role };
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
    const { email, password, role } = this.newUser;
    this.userService.create(email, password, role).subscribe({
      next: user => {
        this.showMessage(`Usuário ${user.email} criado como ${roleLabel(user.role)}.`);
        this.newUser = { email: '', password: '', role: 'editor' };
        form.resetForm(this.newUser);
        this.load();
      },
      error: error => this.showError(error)
    });
  }

  toggleActive(user: User): void {
    this.change(user, { active: !user.active }, user.active ? 'desativado; as sessões abertas foram encerradas' : 'reativado');
  }

  toggleRole(user: User): void {
    const role: Role = user.role === 'admin' ? 'editor' : 'admin';
    this.change(user, { role }, `agora é ${roleLabel(role)}`);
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
        this.showMessage(`${updated.email} ${description}.`);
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
