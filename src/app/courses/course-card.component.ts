import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { Course, durationLabel, levelLabel, studentsLabel } from './course';

/**
 * Cartão da vitrine. O link do título cobre o cartão inteiro (stretched-link): um único alvo
 * de toque grande, lido uma só vez pelo leitor de tela.
 */
@Component({
  selector: 'app-course-card',
  templateUrl: './course-card.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class CourseCardComponent {
  @Input({ required: true }) course!: Course;
  /** Nível do título: h2 na vitrine, h3 dentro de seções. */
  @Input() headingLevel: 2 | 3 = 2;

  readonly levelLabel = levelLabel;
  readonly durationLabel = durationLabel;
  readonly studentsLabel = studentsLabel;
}
