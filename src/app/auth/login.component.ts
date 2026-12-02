import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { safeReturnUrl } from './auth.guard';
import { AuthService } from './auth.service';

@Component({
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  email = '';
  password = '';
  submitting = false;
  errorMessage = '';

  submit(): void {
    this.submitting = true;
    this.errorMessage = '';
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'))),
      error: (error: HttpErrorResponse) => {
        this.submitting = false;
        this.password = '';
        this.errorMessage = error.status === 0
          ? 'Não foi possível falar com o servidor. Tente novamente.'
          : error.error?.error ?? 'Não foi possível entrar. Confira os dados e tente de novo.';
      }
    });
  }
}
