import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';

import { catchError, of, Subject, Subscription, switchMap, tap } from 'rxjs';

import { BarItem } from '../shared/component/charts/bar-list.component';
import { ColumnPoint } from '../shared/component/charts/column-chart.component';
import { activityText, AdminDashboard, Period, PERIODS, Series, seriesLabel, seriesUnit } from './dashboard';
import { DashboardService } from './dashboard.service';

/** Painel do administrador: período, indicadores, série diária, categorias, cursos e atividade. */
@Component({
  templateUrl: './admin-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private readonly service = inject(DashboardService);
  private readonly period$ = new Subject<Period>();
  private readonly subscription = new Subscription();

  readonly periods = PERIODS;
  readonly allSeries: Series[] = ['enrollments', 'signups', 'completions'];
  readonly seriesLabel = seriesLabel;
  readonly seriesUnit = seriesUnit;
  readonly activityText = activityText;

  period: Period = 30;
  series: Series = 'enrollments';
  data: AdminDashboard | null = null;
  loading = true;
  loadError = '';

  ngOnInit(): void {
    // switchMap: trocar de período rápido descarta a resposta antiga.
    this.subscription.add(this.period$.pipe(
      tap(() => {
        this.loading = true;
        this.loadError = '';
      }),
      switchMap(days => this.service.admin(days).pipe(catchError(() => {
        this.loadError = 'Não foi possível carregar o painel. Tente de novo.';
        return of(null);
      })))
    ).subscribe(data => {
      this.loading = false;
      if (data) {
        this.data = data;
      }
    }));
    this.load(this.period);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  load(period: Period): void {
    this.period = period;
    this.period$.next(period);
  }

  get points(): ColumnPoint[] {
    return (this.data?.daily ?? []).map(day => ({ date: day.date, value: day[this.series] }));
  }

  get categoryBars(): BarItem[] {
    return (this.data?.byCategory ?? []).filter(item => item.enrollments > 0)
      .map(item => ({
        label: item.name,
        value: item.enrollments,
        note: `${item.courses} ${item.courses === 1 ? 'curso' : 'cursos'}`,
        link: ['/courses'],
        queryParams: { categoria: item.slug }
      }));
  }

  get courseBars(): BarItem[] {
    return (this.data?.topCourses ?? []).map(item => ({
      label: item.name,
      value: item.students,
      note: `${item.completionRate.toLocaleString('pt-BR')}% concluíram`,
      link: ['/courses', item.id]
    }));
  }
}
