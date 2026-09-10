import { Component } from '@angular/core';

@Component({
  selector: 'app-estudiante-uso',
  imports: [],
  templateUrl: './uso.html',
  styleUrl: './uso.scss',
})
export class Uso {
  anual = [450, 520, 620, 750, 820, 700, 730, 690, 820, 790, 680, 550];
  meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  semanal = [2, 0, 2, 0, 2, 0, 0];
  diasSemana = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];

  maxAnual = Math.max(...this.anual);
  maxSemanal = Math.max(...this.semanal, 1);

  anilloFutbol = { usadas: 4, total: 6 };
  anilloHandball = { usadas: 6, total: 6 };

  porcentaje(usadas: number, total: number) {
    return Math.round((usadas / total) * 100);
  }
}
