import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export interface BarItem {
  label: string;
  value: number;
  /** Texto extra ao lado do valor, ex.: "50% concluíram". */
  note?: string;
  /** Página do item (ex.: ['/courses', 7]); com ele, o rótulo vira link. */
  link?: (string | number)[];
  queryParams?: Record<string, string>;
}

/**
 * Barras horizontais de uma série, com o valor escrito na ponta de cada barra (o rótulo nunca
 * depende só da cor nem do passar do mouse). É uma lista: o leitor de tela lê nome e valor juntos.
 */
@Component({
  selector: 'app-bar-list',
  template: `
    @if (items.length) {
      <ol class="list-unstyled mb-0 d-grid gap-2" [attr.aria-label]="label">
        @for (item of items; track item.label) {
          <li class="mb-bar-row">
            <div class="d-flex justify-content-between gap-2 small">
              @if (item.link) {
                <a class="text-truncate" [routerLink]="item.link" [queryParams]="item.queryParams" [title]="item.label">{{ item.label }}</a>
              } @else {
                <span class="text-truncate" [title]="item.label">{{ item.label }}</span>
              }
              <span class="fw-semibold text-nowrap">
                {{ item.value }} <span class="visually-hidden">{{ unit }}</span>
                @if (item.note) { <span class="text-body-secondary fw-normal">· {{ item.note }}</span> }
              </span>
            </div>
            <div class="mb-bar-track" aria-hidden="true">
              <div class="mb-bar-fill" [style.width.%]="percent(item.value)"></div>
            </div>
          </li>
        }
      </ol>
    } @else {
      <p class="text-body-secondary small mb-0">{{ empty }}</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class BarListComponent {
  @Input({ required: true }) items: BarItem[] = [];
  @Input({ required: true }) label = '';
  @Input() unit = '';
  @Input() empty = 'Sem dados no período.';

  percent(value: number): number {
    const max = Math.max(0, ...this.items.map(item => item.value));
    return max > 0 ? (value / max) * 100 : 0;
  }
}
