import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { CategoriaIncidencia, EstadoIncidencia, Incidencia, PrioridadIncidencia } from '../../../shared/models';
import { IaService } from '../../../core/ia/ia.service';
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
  private ia = inject(IaService);

  categorias: ('Todas' | CategoriaIncidencia)[] = ['Todas', 'Infraestructura', 'Equipamiento', 'Iluminacion', 'Limpieza', 'Seguridad'];
  filtroCategoria = signal<'Todas' | CategoriaIncidencia>('Todas');

  /** Clasificacion IA: la guardada al reportar o, para reportes antiguos, calculada al vuelo. */
  private cacheIa = new Map<string, { categoria: CategoriaIncidencia; prioridad: PrioridadIncidencia; confianza: number }>();
  clasif(i: Incidencia) {
    if (i.categoria && i.prioridad) return { categoria: i.categoria, prioridad: i.prioridad, confianza: i.confianza ?? 1 };
    let c = this.cacheIa.get(i.id);
    if (!c) {
      const r = this.ia.clasificarIncidencia(i.descripcion);
      c = { categoria: r.categoria, prioridad: r.prioridad, confianza: r.confianza };
      this.cacheIa.set(i.id, c);
    }
    return c;
  }
  fechaHora = fechaHora;

  estados: EstadoIncidencia[] = ['Pendiente', 'Revision', 'Resuelto'];
  filtro = signal<'Todas' | EstadoIncidencia>('Todas');
  busqueda = signal('');

  incidencias = this.data.incidencias;
  nuevasHoy = computed(() => this.incidencias().filter((i) => i.fecha.startsWith(hoyIso())).length);
  enRevision = computed(() => this.incidencias().filter((i) => i.estado === 'Revision').length);
  abiertas = computed(() => this.incidencias().filter((i) => i.estado !== 'Resuelto').length);
  resueltas = computed(() => this.incidencias().filter((i) => i.estado === 'Resuelto').length);
  criticas = computed(() => this.incidencias().filter((i) => i.estado !== 'Resuelto' && this.clasif(i).prioridad === 'Alta').length);

  conteo = (f: 'Todas' | EstadoIncidencia) => (f === 'Todas' ? this.incidencias().length : this.incidencias().filter((i) => i.estado === f).length);

  filtradas = computed(() => {
    const f = this.filtro();
    const q = this.busqueda().trim().toLowerCase();
    const cat = this.filtroCategoria();
    const orden: Record<EstadoIncidencia, number> = { Pendiente: 0, Revision: 1, Resuelto: 2 };
    const prio: Record<PrioridadIncidencia, number> = { Alta: 0, Media: 1, Baja: 2 };
    // Cola de atencion: abiertas primero y, dentro de cada estado, por prioridad sugerida por la IA
    return this.incidencias()
      .filter((i) => (f === 'Todas' || i.estado === f) && (cat === 'Todas' || this.clasif(i).categoria === cat) && (!q || `${i.id} ${i.alumno} ${i.descripcion} ${this.data.nombreRecinto(i.recintoId)}`.toLowerCase().includes(q)))
      .sort((a, b) => orden[a.estado] - orden[b.estado] || prio[this.clasif(a).prioridad] - prio[this.clasif(b).prioridad] || b.fecha.localeCompare(a.fecha));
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
