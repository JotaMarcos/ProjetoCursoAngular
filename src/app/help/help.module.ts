import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { GlossaryComponent } from './glossary.component';

@NgModule({
  declarations: [GlossaryComponent],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild([{ path: 'glossario', component: GlossaryComponent, title: 'Glossário · Master Bareh' }])
  ]
})
export class HelpModule {}
