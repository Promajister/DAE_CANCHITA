import { Component, computed, signal } from '@angular/core';
import { Incidencia } from '../../../shared/models';
import { INCIDENCIAS } from '../../../shared/mock-data';

const FLUJO: Incidencia['estado'][] = ['Pendiente', 'Revision', 'Resuelto'];

@Component({
  selector: 'app-admin-incidencias',
  imports: [],
  templateUrl: './incidencias.html',
  styleUrl: './incidencias.scss',
})
export class Incidencias {
  incidencias = signal<Incidencia[]>([...INCIDENCIAS]);
  detalleAbiertoId = signal<string | null>(null);

  hoy = new Date().toISOString().slice(0, 10);

  nuevas = computed(() => this.incidencias().filter((i) => i.fecha.startsWith(this.hoy)).length);
  enRevision = computed(() => this.incidencias().filter((i) => i.estado === 'Revision').length);
  totalAbiertos = computed(() => this.incidencias().filter((i) => i.estado !== 'Resuelto').length);

  verDetalle(i: Incidencia) {
    this.detalleAbiertoId.set(this.detalleAbiertoId() === i.id ? null : i.id);
  }

  cambiarEstado(i: Incidencia) {
    const idx = FLUJO.indexOf(i.estado);
    const siguiente = FLUJO[Math.min(idx + 1, FLUJO.length - 1)];
    this.incidencias.update((list) =>
      list.map((x) => (x.id === i.id ? { ...x, estado: siguiente } : x)),
    );
  }
}
