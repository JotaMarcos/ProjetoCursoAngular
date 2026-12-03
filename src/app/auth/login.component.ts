import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, ChangeDetectionStrategy, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { Observable } from 'rxjs';

import { safeReturnUrl } from './auth.guard';
import { AuthService } from './auth.service';
import { AuthOptions, externalLoginMessage, User } from './user';

/** Mensagem para quem não é da área: diz o que houve e o que fazer. */
export function authErrorMessage(error: HttpErrorResponse, fallback: string): string {
  if (error.status === 0 || error.status === 502 || error.status === 503 || error.status === 504) {
    return 'Não foi possível falar com o servidor. Confira a internet e tente de novo em instantes.';
  }
  return error.error?.errors?.join(' ') ?? error.error?.error ?? fallback;
}

@Component({
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly options$: Observable<AuthOptions> = this.auth.options();
  /** Para onde voltar; os botões dos provedores levam junto. */
  readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
  @ViewChild('loginForm') private loginForm?: NgForm;

  login = '';
  password = '';
  showPassword = false;
  capsLock = false;
  submitting = false;
  /** Volta de um provedor com falha: /login?erro=<motivo>. */
  errorMessage = externalLoginMessage(this.route.snapshot.queryParamMap.get('erro'));

  submit(): void {
    this.run(this.auth.login(this.login, this.password), 'Não foi possível entrar. Confira os dados e tente de novo.');
  }

  tryDemo(): void {
    this.run(this.auth.loginDemo(), 'A conta de demonstração não está disponível agora.');
  }

  /** Aviso de Caps Lock: causa comum de senha "errada" para quem digita pouco. */
  checkCapsLock(event: KeyboardEvent): void {
    this.capsLock = event.getModifierState?.('CapsLock') ?? false;
  }

  private run(request: Observable<User>, fallback: string): void {
    this.submitting = true;
    this.errorMessage = '';
    request.subscribe({
      next: () => this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'))),
      error: (error: HttpErrorResponse) => {
        this.submitting = false;
        this.password = '';
        // O alerta já explica a falha: sem isto, a senha limpa (e, na demo, os campos vazios)
        // apareceriam em vermelho como se a pessoa tivesse esquecido de preencher.
        this.loginForm?.resetForm({ login: this.login, password: '' });
        this.errorMessage = authErrorMessage(error, fallback);
      }
    });
  }
}
