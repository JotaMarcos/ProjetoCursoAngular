import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../../auth/auth.service';
import { firstName, roleLabel } from '../../../auth/user';

@Component({
  selector: 'app-nav-bar',
  templateUrl: './nav-bar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})

export class NavBarComponent {
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly roleLabel = roleLabel;
  readonly firstName = firstName;

  // Controla o menu em telas pequenas sem depender do JavaScript do Bootstrap.
  collapsed = true;

  logout(): void {
    this.collapsed = true;
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/courses']),
      error: () => this.router.navigate(['/courses'])
    });
  }
}
