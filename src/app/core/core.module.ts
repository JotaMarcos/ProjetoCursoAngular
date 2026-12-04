import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';

import { AppearanceMenuComponent } from './component/appearance-menu/appearance-menu.component';
import { Error404Component } from './component/error-404/error-404.component';
import { NavBarComponent } from './component/nav-bar/nav-bar.component';

@NgModule({
  declarations: [
    NavBarComponent,
    AppearanceMenuComponent,
    Error404Component
  ],
  imports: [
    CommonModule,
    RouterModule
  ],
  exports: [
    NavBarComponent
  ]
})
export class CoreModule {
}
