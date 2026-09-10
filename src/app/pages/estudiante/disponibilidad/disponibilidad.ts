import { Component, signal } from '@angular/core';
import { CeldaDisponibilidad } from '../../../shared/models';
import { DIAS_SEMANA, HORAS_DIA, generarDisponibilidad } from '../../../shared/mock-data';

@Component({
  selector: 'app-estudiante-disponibilidad',
  imports: [],
  templateUrl: './disponibilidad.html',
  styleUrl: './disponibilidad.scss',
})
export class Disponibilidad {
  dias = DIAS_SEMANA;
  horas = HORAS_DIA;
  grid = generarDisponibilidad();

  seleccion = signal<{ fila: number; col: number } | null>(null);
  confirmado = signal(false);

  seleccionar(fila: number, col: number, celda: CeldaDisponibilidad) {
    if (celda.estado !== 'libre') return;
    this.seleccion.set({ fila, col });
    this.confirmado.set(false);
  }

  esSeleccionada(fila: number, col: number) {
    const s = this.seleccion();
    return !!s && s.fila === fila && s.col === col;
  }

  proceder() {
    if (this.seleccion()) this.confirmado.set(true);
  }
}
