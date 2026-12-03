import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

import { StarModule } from '../shared/component/star/star.module';
import { CourseCardComponent } from './course-card.component';

/** Cartão de curso, usado na vitrine e no painel do aluno, sem trazer as rotas de cursos junto. */
@NgModule({
  declarations: [CourseCardComponent],
  imports: [CommonModule, RouterModule, StarModule],
  exports: [CourseCardComponent]
})
export class CourseCardModule {}