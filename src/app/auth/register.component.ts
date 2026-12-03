import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Observable } from 'rxjs';

import { safeReturnUrl } from './auth.guard';
import { AuthService } from './auth.service';
import { authErrorMessage } from './login.component';
import { AuthOptions, PASSWORD_MIN_LENGTH, Registration, suggestUsername, USERNAME_PATTERN } from './user';

@Component({
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly passwordMinLength = PASSWORD_MIN_LENGTH;
  readonly usernamePattern = USERNAME_PATTERN;
  readonly options$: Observable<AuthOptions> = this.auth.options();
  readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

  data: Registration = { name: '', username: '', email: '', password: '' };
  showPassword = false;
  submitting = false;
  errorMessage = '';
  /** Enquanto a pessoa não mexe no nome de usuário, ele acompanha o nome digitado. */
  private usernameEdited = false;

  onNameChange(name: string): void {
    this.data.name = name;
    if (!this.usernameEdited) {
      this.data.username = suggestUsername(name);
    }
  }

  onUsernameChange(username: string): void {
    this.usernameEdited = true;
    this.data.username = username.trim().toLowerCase();
  }

  /** Contagem visível: mais fácil de entender do que um medidor de força. */
  get missingCharacters(): number {
    return Math.max(0, this.passwordMinLength - this.data.password.length);
  }

  submit(): void {
    this.submitting = true;
    this.errorMessage = '';
    this.auth.register(this.data).subscribe({
      next: () => this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'))),
      error: (error: HttpErrorResponse) => {
        this.submitting = false;
        this.errorMessage = authErrorMessage(error, 'Não foi possível criar a conta. Confira os dados e tente de novo.');
      }
    });
  }
}
