import { Component } from '@angular/core';
import { EVENTOS } from '../../../shared/mock-data';

@Component({
  selector: 'app-estudiante-eventos',
  imports: [],
  templateUrl: './eventos.html',
  styleUrl: './eventos.scss',
})
export class Eventos {
  eventos = EVENTOS;
}
