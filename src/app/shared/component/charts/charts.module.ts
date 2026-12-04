import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

import { BarListComponent } from './bar-list.component';
import { ColumnChartComponent } from './column-chart.component';

/** Gráficos em HTML e SVG, sem biblioteca: cores e textos vêm dos tokens --mb-* (docs/design-system.md). */
@NgModule({
  declarations: [ColumnChartComponent, BarListComponent],
  imports: [CommonModule, RouterModule],
  exports: [ColumnChartComponent, BarListComponent]
})
export class ChartsModule {}
