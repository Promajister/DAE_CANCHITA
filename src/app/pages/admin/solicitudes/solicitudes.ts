import { Component, computed, signal } from '@angular/core';
import { SolicitudReserva } from '../../../shared/models';
import { SOLICITUDES } from '../../../shared/mock-data';

@Component({
  selector: 'app-admin-solicitudes',
  imports: [],
  templateUrl: './solicitudes.html',
  styleUrl: './solicitudes.scss',
})
export class Solicitudes {
  solicitudes = signal<SolicitudReserva[]>([...SOLICITUDES]);

  pendientes = computed(() => this.solicitudes().filter((s) => s.estado === 'Pendiente').length);
  aprobadas = computed(() => this.solicitudes().filter((s) => s.estado === 'Aprobada').length);

  resolver(s: SolicitudReserva, estado: SolicitudReserva['estado']) {
    this.solicitudes.update((list) => list.map((x) => (x.id === s.id ? { ...x, estado } : x)));
  }
}
