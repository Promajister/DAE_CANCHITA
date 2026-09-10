import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../../shared/header/header';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, Header],
  template: `
    <app-header role="Admin" homeLink="/admin"></app-header>
    <router-outlet></router-outlet>
  `,
})
export class AdminLayout {}
