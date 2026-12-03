import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { canEditCourses, requireUser } from '../auth/auth.guard';
import { AppPipeModule } from '../pipe/app-pipe.modules';
import { StarModule } from '../shared/component/star/star.module';
import { CatalogComponent } from './catalog.component';
import { CourseCardComponent } from './course-card.component';
import { CourseDetailComponent } from './course-detail.component';
import { CourseInfoComponent } from './course-info.component';
import { CourseListComponent } from './course-list.component';
import { MyCoursesComponent } from './my-courses.component';

@NgModule({
  declarations: [
    CatalogComponent,
    CourseCardComponent,
    CourseDetailComponent,
    CourseListComponent,
    CourseInfoComponent,
    MyCoursesComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    StarModule,
    AppPipeModule,
    RouterModule.forChild([
      { path: 'courses', component: CatalogComponent, title: 'Cursos · Master Bareh' },
      { path: 'courses/:id', component: CourseDetailComponent, title: 'Curso · Master Bareh' },
      { path: 'my-courses', component: MyCoursesComponent, canActivate: [requireUser()], title: 'Meus cursos · Master Bareh' },
      { path: 'course/manage', component: CourseListComponent, canActivate: [canEditCourses], title: 'Gerenciar cursos · Master Bareh' },
      { path: 'course/new', component: CourseInfoComponent, canActivate: [canEditCourses], title: 'Cadastrar curso · Master Bareh' },
      { path: 'course/info/:id', component: CourseInfoComponent, canActivate: [canEditCourses], title: 'Editar curso · Master Bareh' }
    ])
  ],
  exports: [CourseCardComponent]
})
export class CourseModule {}
