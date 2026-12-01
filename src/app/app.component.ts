import { Component, inject } from '@angular/core';

import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  standalone: false
})
export class AppComponent {
  title = 'course-manager';

  constructor() {
    // Descobre se já existe sessão (cookie) sem atrasar a abertura da lista pública.
    inject(AuthService).ensureLoaded();
  }


  name: string = 'João Marcos';
}
