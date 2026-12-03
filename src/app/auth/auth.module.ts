import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { isGuest } from './auth.guard';
import { LoginComponent } from './login.component';
import { ProviderButtonsComponent } from './provider-buttons.component';
import { RegisterComponent } from './register.component';

@NgModule({
  declarations: [LoginComponent, RegisterComponent, ProviderButtonsComponent],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild([
      { path: 'login', component: LoginComponent, canActivate: [isGuest], title: 'Entrar · Master Bareh' },
      { path: 'cadastro', component: RegisterComponent, canActivate: [isGuest], title: 'Criar conta · Master Bareh' }
    ])
  ]
})
export class AuthModule {}
