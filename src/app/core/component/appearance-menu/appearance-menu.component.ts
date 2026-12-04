import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, ViewChild } from '@angular/core';

import { THEME_ACCENTS, THEME_MODES, ThemeAccent, ThemeMode, ThemeService } from '../../theme.service';

/**
 * Botão "Aparência" da navegação (ADR 0027): abre um painel com o modo de cor e a paleta.
 * Padrão de divulgação (botão + região): abre e fecha pelo botão, Esc fecha e devolve o foco.
 */
@Component({
  selector: 'app-appearance-menu',
  templateUrl: './appearance-menu.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AppearanceMenuComponent {
  readonly theme = inject(ThemeService);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly modes = THEME_MODES;
  readonly accents = THEME_ACCENTS;
  open = false;
  announcement = '';

  @ViewChild('toggle') private toggleButton?: ElementRef<HTMLButtonElement>;

  setMode(mode: ThemeMode, label: string): void {
    this.theme.setMode(mode);
    this.announcement = `Modo de cor: ${label}.`;
  }

  setAccent(accent: ThemeAccent, label: string): void {
    this.theme.setAccent(accent);
    this.announcement = `Cor de destaque: ${label}.`;
  }

  close(returnFocus: boolean): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    if (returnFocus) {
      this.toggleButton?.nativeElement.focus();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close(true);
  }

  /** Clique fora do painel fecha sem roubar o foco de onde a pessoa clicou. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.close(false);
    }
  }
}
