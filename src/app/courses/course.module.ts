import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { canEditCourses } from '../auth/auth.guard';
import { AppPipeModule } from '../pipe/app-pipe.modules';
import { StarModule } from '../shared/component/star/star.module';
import { CourseInfoComponent } from './course-info.component';
import { CourseListComponent } from './course-list.component';

@NgModule({
  declarations: [
    CourseListComponent,
    CourseInfoComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    StarModule,
    AppPipeModule,
    RouterModule.forChild([
        {
          path: 'courses', component: CourseListComponent, title: 'Cursos · Master Bareh'
        },
        {
          path: 'course/new', component: CourseInfoComponent, canActivate: [canEditCourses], title: 'Cadastrar curso · Master Bareh'
        },
        {
          path: 'course/info/:id', component: CourseInfoComponent, canActivate: [canEditCourses], title: 'Editar curso · Master Bareh'
        }
    ])
  ]
})
export class CourseModule {
}









