import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Incidencia } from '../../../shared/models';
import { MIS_REPORTES, RECINTOS } from '../../../shared/mock-data';

@Component({
  selector: 'app-estudiante-reportes',
  imports: [FormsModule],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
})
export class Reportes {
  reportes = signal<Incidencia[]>([...MIS_REPORTES]);
  recintos = RECINTOS;

  usuario = '';
  fecha = '';
  hora = '';
  recintoAfectado = this.recintos[0]?.nombre ?? '';
  descripcion = '';
  enviado = signal(false);

  enviar() {
    if (!this.usuario || !this.descripcion) return;
    const id = 'DAE-0' + (this.reportes().length + 8);
    this.reportes.update((list) => [
      { id, alumno: this.usuario, recinto: this.recintoAfectado, descripcion: this.descripcion, fecha: this.fecha || 'Hoy', estado: 'Pendiente' },
      ...list,
    ]);
    this.enviado.set(true);
    this.usuario = '';
    this.fecha = '';
    this.hora = '';
    this.descripcion = '';
  }

  cancelar() {
    this.usuario = '';
    this.fecha = '';
    this.hora = '';
    this.descripcion = '';
    this.enviado.set(false);
  }
}
