import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AuthService } from './auth/auth.service';
import { ThemeService } from './core/theme.service';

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
    // Tema escolhido (ou o do dispositivo), acompanhando mudanças do sistema (ADR 0027).
    inject(ThemeService);
  }

  /** O href "#conteudo" mudaria a rota (base href "/"): move o foco sem navegar. */
  skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('conteudo')?.focus();
  }
}
