import { TestBed } from '@angular/core/testing';

import { BarListComponent } from './bar-list.component';
import { ChartsModule } from './charts.module';
import { ColumnChartComponent, niceMax, shortDate } from './column-chart.component';

describe('niceMax e shortDate', () => {
  it.each([[0, 1], [1, 1], [3, 5], [7, 10], [12, 20], [180, 200]])('teto de %i é %i', (value, expected) => {
    expect(niceMax(value)).toBe(expected);
  });

  it('data curta sem fuso', () => {
    expect(shortDate('2026-12-03')).toBe('03/12');
  });
});

describe('ColumnChartComponent', () => {
  const points = [
    { date: '2026-12-01', value: 0 },
    { date: '2026-12-02', value: 3 },
    { date: '2026-12-03', value: 1 }
  ];

  const render = () => {
    TestBed.configureTestingModule({ imports: [ChartsModule] });
    const fixture = TestBed.createComponent(ColumnChartComponent);
    fixture.componentRef.setInput('points', points);
    fixture.componentRef.setInput('unit', ['matrícula', 'matrículas']);
    fixture.componentRef.setInput('label', 'Matrículas por dia');
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  };

  it('começa no último dia, com a leitura em texto e o total no nome acessível', () => {
    const { root } = render();
    expect(root.querySelector('.mb-chart-readout')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('03/12: 1 matrícula');
    expect(root.querySelector('svg')!.getAttribute('aria-label')).toContain('Total no período: 4');
    // Dia sem movimento não desenha coluna (caminho vazio); os outros, sim.
    expect(Array.from(root.querySelectorAll('.mb-chart-bar')).map(bar => Boolean(bar.getAttribute('d')))).toEqual([false, true, true]);
  });

  it('setas, Home e End percorrem os dias pelo teclado', () => {
    const { fixture, root } = render();
    const svg = root.querySelector('svg')!;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    fixture.detectChanges();
    expect(root.querySelector('.mb-chart-readout')!.textContent).toContain('3 matrículas');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    fixture.detectChanges();
    expect(root.querySelector('.mb-chart-readout')!.textContent).toContain('01/12');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(fixture.componentInstance.active).toBe(0);
  });

  it('a tabela traz todos os dias', () => {
    const { root } = render();
    expect(root.querySelectorAll('details tbody tr')).toHaveLength(3);
  });
});

describe('BarListComponent', () => {
  it('barras proporcionais ao maior valor, com valor e nota escritos', () => {
    TestBed.configureTestingModule({ imports: [ChartsModule] });
    const fixture = TestBed.createComponent(BarListComponent);
    fixture.componentRef.setInput('items', [{ label: 'Dados', value: 4, note: '2 cursos' }, { label: 'Design', value: 1 }]);
    fixture.componentRef.setInput('label', 'Matrículas por categoria');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const widths = Array.from(root.querySelectorAll<HTMLElement>('.mb-bar-fill')).map(bar => bar.style.width);
    expect(widths).toEqual(['100%', '25%']);
    expect(root.querySelector('li')!.textContent).toContain('2 cursos');
  });

  it('sem itens mostra a mensagem de vazio', () => {
    TestBed.configureTestingModule({ imports: [ChartsModule] });
    const fixture = TestBed.createComponent(BarListComponent);
    fixture.componentRef.setInput('items', []);
    fixture.componentRef.setInput('label', 'x');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sem dados no período.');
  });
});
