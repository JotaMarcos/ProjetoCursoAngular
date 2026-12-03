import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

import { isAdmin, requireUser } from '../auth/auth.guard';
import { CourseCardModule } from '../courses/course-card.module';
import { ChartsModule } from '../shared/component/charts/charts.module';
import { AdminDashboardComponent } from './admin-dashboard.component';
import { StudentDashboardComponent } from './student-dashboard.component';

@NgModule({
  declarations: [AdminDashboardComponent, StudentDashboardComponent],
  imports: [
    CommonModule,
    ChartsModule,
    CourseCardModule,
    RouterModule.forChild([
      { path: 'dashboard', component: StudentDashboardComponent, canActivate: [requireUser()], title: 'Meu painel · Master Bareh' },
      { path: 'admin/dashboard', component: AdminDashboardComponent, canActivate: [isAdmin], title: 'Painel do administrador · Master Bareh' }
    ])
  ]
})
export class DashboardModule {}
