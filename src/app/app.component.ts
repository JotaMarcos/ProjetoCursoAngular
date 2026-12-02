import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AppComponent {
  constructor() {
    // Descobre se já existe sessão (cookie) sem atrasar a abertura da lista pública.
    inject(AuthService).ensureLoaded();
    followSystemTheme();
  }

  /** O href "#conteudo" mudaria a rota (base href "/"): move o foco sem navegar. */
  skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('conteudo')?.focus();
  }
}

/** Tema claro ou escuro do Bootstrap conforme a preferência do sistema, inclusive se ela mudar. */
function followSystemTheme(): void {
  if (typeof window.matchMedia !== 'function') {
    return;
  }
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => document.documentElement.setAttribute('data-bs-theme', dark.matches ? 'dark' : 'light');
  apply();
  dark.addEventListener('change', apply);
}
