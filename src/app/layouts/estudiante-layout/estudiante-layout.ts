import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../../shared/header/header';

@Component({
  selector: 'app-estudiante-layout',
  imports: [RouterOutlet, Header],
  template: `
    <app-header role="Estudiante" homeLink="/estudiante"></app-header>
    <router-outlet></router-outlet>
  `,
})
export class EstudianteLayout {}
