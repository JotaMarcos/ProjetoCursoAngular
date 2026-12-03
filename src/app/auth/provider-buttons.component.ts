import { Component, ChangeDetectionStrategy, Input } from '@angular/core';

import { environment } from '../../environments/environment';
import { ProviderId } from './user';

interface ProviderView {
  id: ProviderId;
  label: string;
  icon: string;
}

const PROVIDERS: Record<ProviderId, ProviderView> = {
  google: { id: 'google', label: 'Google (Gmail)', icon: 'fa-google' },
  microsoft: { id: 'microsoft', label: 'Microsoft (Outlook ou Hotmail)', icon: 'fa-microsoft' },
  github: { id: 'github', label: 'GitHub', icon: 'fa-github' }
};

/**
 * Botões "Continuar com ...". São links comuns (navegação inteira até a API, que leva ao provedor):
 * funcionam com teclado, leitor de tela e sem JavaScript extra. A mesma conta serve para entrar e para se cadastrar.
 */
@Component({
  selector: 'app-provider-buttons',
  template: `
    @if (providers.length) {
      <ul class="list-unstyled d-grid gap-2 mb-0" aria-label="Entrar com outra conta">
        @for (provider of views; track provider.id) {
          <li>
            <a class="btn btn-outline-secondary btn-lg w-100 mb-provider-button" [attr.href]="hrefFor(provider.id)">
              <span class="fa-brands {{ provider.icon }}" aria-hidden="true"></span>
              Continuar com {{ provider.label }}
            </a>
          </li>
        }
      </ul>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ProviderButtonsComponent {
  @Input() providers: ProviderId[] = [];
  /** Caminho interno para onde voltar depois de entrar; a API confere de novo. */
  @Input() returnUrl: string | null = null;

  get views(): ProviderView[] {
    return this.providers.filter(id => id in PROVIDERS).map(id => PROVIDERS[id]);
  }

  hrefFor(provider: ProviderId): string {
    const base = `${environment.apiUrl}/auth/oauth/${provider}/start`;
    return this.returnUrl ? `${base}?returnUrl=${encodeURIComponent(this.returnUrl)}` : base;
  }
}
