import { ChangeDetectionStrategy, Component, ElementRef, Input, OnChanges, ViewChild } from '@angular/core';

export interface ColumnPoint {
  /** Data YYYY-MM-DD. */
  date: string;
  value: number;
}

const HEIGHT = 160;
const SLOT = 28;
const MAX_BAR = 24;
const RADIUS = 4;

/** Teto "redondo" para o eixo: 0, 1, 2, 5, 10, 20, 50... */
export function niceMax(value: number): number {
  if (value <= 0) {
    return 1;
  }
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find(multiple => multiple * power >= value)!;
  return step * power;
}

/** "2026-12-03" para "03/12": sem fuso, a data já vem no horário do painel. */
export function shortDate(date: string): string {
  const [, month, day] = date.split('-');
  return `${day}/${month}`;
}

/**
 * Colunas de uma série por dia (uma cor; o título diz o que é, sem legenda). Interativo:
 * o ponteiro ou as setas do teclado escolhem o dia, e a leitura aparece em texto, anunciada
 * ao leitor de tela. A tabela com todos os valores fica logo abaixo.
 */
@Component({
  selector: 'app-column-chart',
  templateUrl: './column-chart.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class ColumnChartComponent implements OnChanges {
  @Input({ required: true }) points: ColumnPoint[] = [];
  /** Nome da série no singular e no plural: "matrícula" / "matrículas". */
  @Input({ required: true }) unit: [string, string] = ['item', 'itens'];
  @Input({ required: true }) label = '';
  @ViewChild('svg') svg?: ElementRef<SVGSVGElement>;

  readonly height = HEIGHT;
  readonly shortDate = shortDate;
  active = -1;
  max = 1;

  ngOnChanges(): void {
    this.max = niceMax(Math.max(0, ...this.points.map(point => point.value)));
    this.active = this.points.length - 1;
  }

  get width(): number {
    return Math.max(1, this.points.length) * SLOT;
  }

  get barWidth(): number {
    return Math.min(MAX_BAR, SLOT - 4);
  }

  /** Coluna com o topo arredondado (4 px) e a base reta, crescendo da linha de base. */
  barPath(index: number): string {
    const value = this.points[index]!.value;
    const height = value > 0 ? Math.max(2, (value / this.max) * HEIGHT) : 0;
    if (height === 0) {
      return '';
    }
    const x = index * SLOT + (SLOT - this.barWidth) / 2;
    const y = HEIGHT - height;
    const r = Math.min(RADIUS, height, this.barWidth / 2);
    const w = this.barWidth;
    return `M${x},${HEIGHT} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${HEIGHT} Z`;
  }

  gridLines(): number[] {
    return [0, this.max / 2, this.max];
  }

  y(value: number): number {
    return HEIGHT - (value / this.max) * HEIGHT;
  }

  /** Rótulos do eixo X: primeiro, meio e último dia. */
  get xTicks(): number[] {
    const last = this.points.length - 1;
    return last < 0 ? [] : [...new Set([0, Math.floor(last / 2), last])];
  }

  xCenter(index: number): number {
    return index * SLOT + SLOT / 2;
  }

  describe(index: number): string {
    const point = this.points[index];
    if (!point) {
      return '';
    }
    const [one, many] = this.unit;
    return `${shortDate(point.date)}: ${point.value} ${point.value === 1 ? one : many}`;
  }

  get total(): number {
    return this.points.reduce((sum, point) => sum + point.value, 0);
  }

  onPointer(event: PointerEvent): void {
    const svg = this.svg?.nativeElement;
    if (!svg || !this.points.length) {
      return;
    }
    const box = svg.getBoundingClientRect();
    const ratio = box.width ? (event.clientX - box.left) / box.width : 0;
    this.active = Math.min(this.points.length - 1, Math.max(0, Math.floor(ratio * this.points.length)));
  }

  onKey(event: KeyboardEvent): void {
    const last = this.points.length - 1;
    const moves: Record<string, number> = { ArrowLeft: this.active - 1, ArrowRight: this.active + 1, Home: 0, End: last };
    if (event.key in moves) {
      event.preventDefault();
      this.active = Math.min(last, Math.max(0, moves[event.key]!));
    }
  }
}
