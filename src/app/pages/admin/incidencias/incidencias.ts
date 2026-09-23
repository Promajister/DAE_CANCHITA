import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { EstadoIncidencia, Incidencia } from '../../../shared/models';
import { StatCard } from '../../../shared/stat-card/stat-card';
import { Badge } from '../../../shared/badge/badge';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';
import { fechaHora, hoyIso } from '../../../core/fechas';

@Component({
  selector: 'app-admin-incidencias',
  imports: [FormsModule, StatCard, Badge, Modal, Icon],
  templateUrl: './incidencias.html',
  styleUrl: './incidencias.scss',
})
export class Incidencias {
  data = inject(DataService);
  private toast = inject(ToastService);
  fechaHora = fechaHora;

  estados: EstadoIncidencia[] = ['Pendiente', 'Revision', 'Resuelto'];
  filtro = signal<'Todas' | EstadoIncidencia>('Todas');
  busqueda = signal('');

  incidencias = this.data.incidencias;
  nuevasHoy = computed(() => this.incidencias().filter((i) => i.fecha.startsWith(hoyIso())).length);
  enRevision = computed(() => this.incidencias().filter((i) => i.estado === 'Revision').length);
  abiertas = computed(() => this.incidencias().filter((i) => i.estado !== 'Resuelto').length);
  resueltas = computed(() => this.incidencias().filter((i) => i.estado === 'Resuelto').length);

  conteo = (f: 'Todas' | EstadoIncidencia) => (f === 'Todas' ? this.incidencias().length : this.incidencias().filter((i) => i.estado === f).length);

  filtradas = computed(() => {
    const f = this.filtro();
    const q = this.busqueda().trim().toLowerCase();
    const orden: Record<EstadoIncidencia, number> = { Pendiente: 0, Revision: 1, Resuelto: 2 };
    return this.incidencias()
      .filter((i) => (f === 'Todas' || i.estado === f) && (!q || `${i.id} ${i.alumno} ${i.descripcion} ${this.data.nombreRecinto(i.recintoId)}`.toLowerCase().includes(q)))
      .sort((a, b) => orden[a.estado] - orden[b.estado] || b.fecha.localeCompare(a.fecha));
  });

  detalle = signal<Incidencia | null>(null);
  cambio = signal<Incidencia | null>(null);
  nuevoEstado: EstadoIncidencia = 'Revision';
  comentario = '';

  pedirCambio(i: Incidencia) {
    this.detalle.set(null);
    this.nuevoEstado = i.estado === 'Pendiente' ? 'Revision' : 'Resuelto';
    this.comentario = '';
    this.cambio.set(i);
  }

  guardarCambio() {
    const i = this.cambio();
    if (!i) return;
    if (this.nuevoEstado === i.estado) {
      this.cambio.set(null);
      return;
    }
    this.data.cambiarEstadoIncidencia(i.id, this.nuevoEstado, this.comentario.trim());
    this.cambio.set(null);
    this.toast.mostrar(`${i.id} ahora esta en estado ${this.nuevoEstado}`);
  }

  actual(id: string) {
    return this.incidencias().find((i) => i.id === id) ?? null;
  }
}
