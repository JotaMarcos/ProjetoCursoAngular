import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AppComponent {
  title = 'master-bareh';

  constructor() {
    // Descobre se já existe sessão (cookie) sem atrasar a abertura da lista pública.
    inject(AuthService).ensureLoaded();
  }


  name: string = 'João Marcos';
}
