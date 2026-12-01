import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { isAdmin } from '../auth/auth.guard';
import { UsersComponent } from './users.component';

@NgModule({
  declarations: [UsersComponent],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild([{ path: 'users', component: UsersComponent, canActivate: [isAdmin], title: 'Usuários · Course Manager' }])
  ]
})
export class UsersModule {}
