import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';

import { AuthService } from '../auth/auth.service';
import { firstName } from '../auth/user';
import { durationLabel } from '../courses/course';
import { LearningSummary } from './dashboard';
import { DashboardService } from './dashboard.service';

/** Painel do aluno: números simples, "continue de onde parou" e sugestões. */
@Component({
  templateUrl: './student-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class StudentDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(DashboardService);

  readonly firstName = firstName;
  readonly durationLabel = durationLabel;

  summary: LearningSummary | null = null;
  loadError = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadError = '';
    this.service.summary().subscribe({
      next: summary => this.summary = summary,
      error: () => this.loadError = 'Não foi possível carregar o seu painel. Tente de novo.'
    });
  }

  /** Mensagem curta e motivadora conforme o momento do aluno. */
  get encouragement(): string {
    const summary = this.summary;
    if (!summary || summary.inProgress + summary.completed === 0) {
      return 'Escolha o primeiro curso: a matrícula é gratuita e leva um clique.';
    }
    if (summary.continueWith) {
      return 'Bom te ver de novo! Continue de onde parou.';
    }
    return 'Você concluiu todos os seus cursos. Que tal um novo desafio?';
  }
}
