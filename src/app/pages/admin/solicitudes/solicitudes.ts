import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { EstadoReserva, Reserva } from '../../../shared/models';
import { StatCard } from '../../../shared/stat-card/stat-card';
import { Badge } from '../../../shared/badge/badge';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';
import { fechaLarga, fechaMedia, hoyIso, rangoHora, yaPaso } from '../../../core/fechas';

@Component({
  selector: 'app-admin-solicitudes',
  imports: [FormsModule, StatCard, Badge, Modal, Icon],
  templateUrl: './solicitudes.html',
  styleUrl: './solicitudes.scss',
})
export class Solicitudes {
  data = inject(DataService);
  private toast = inject(ToastService);
  fechaLarga = fechaLarga;
  fechaMedia = fechaMedia;
  rangoHora = rangoHora;

  filtros: Array<'Todas' | EstadoReserva> = ['Todas', 'Pendiente', 'Confirmada', 'Cancelada', 'Finalizada'];
  filtro = signal<'Todas' | EstadoReserva>('Pendiente');
  busqueda = signal('');
  pagina = signal(0);
  porPagina = 8;

  reservas = this.data.reservas;
  hoyTotal = computed(() => this.reservas().filter((r) => r.fecha === hoyIso() && r.estado !== 'Cancelada').length);
  pendientes = computed(() => this.reservas().filter((r) => r.estado === 'Pendiente').length);
  confirmadas = computed(() => this.reservas().filter((r) => r.estado === 'Confirmada').length);
  canceladas = computed(() => this.reservas().filter((r) => r.estado === 'Cancelada').length);

  conteo = (f: 'Todas' | EstadoReserva) => (f === 'Todas' ? this.reservas().length : this.reservas().filter((r) => r.estado === f).length);

  filtradas = computed(() => {
    const f = this.filtro();
    const q = this.busqueda().trim().toLowerCase();
    const clave = (r: Reserva) => r.fecha + `${r.hora}`.padStart(2, '0');
    const hoy = hoyIso();
    return this.reservas()
      .filter((r) => (f === 'Todas' || r.estado === f) && (!q || `${r.id} ${r.alumno} ${r.rut} ${this.data.nombreRecinto(r.recintoId)}`.toLowerCase().includes(q)))
      .sort((a, b) => {
        const fa = a.fecha >= hoy, fb = b.fecha >= hoy;
        if (fa !== fb) return fa ? -1 : 1;
        return fa ? clave(a).localeCompare(clave(b)) : clave(b).localeCompare(clave(a));
      });
  });

  paginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / this.porPagina)));
  visibles = computed(() => this.filtradas().slice(this.pagina() * this.porPagina, (this.pagina() + 1) * this.porPagina));

  detalle = signal<Reserva | null>(null);
  cancelar = signal<Reserva | null>(null);
  motivo = '';
  enviado = signal(false);

  constructor() {
    effect(() => {
      this.filtro();
      this.busqueda();
      this.pagina.set(0);
    });
  }

  pasada(r: Reserva) {
    return yaPaso(r.fecha, r.hora);
  }

  aprobar(r: Reserva) {
    this.data.cambiarEstadoReserva(r.id, 'Confirmada');
    this.detalle.set(null);
    this.toast.mostrar(`Reserva ${r.id} de ${r.alumno} confirmada`);
  }

  pedirCancelar(r: Reserva) {
    this.motivo = '';
    this.enviado.set(false);
    this.detalle.set(null);
    this.cancelar.set(r);
  }

  confirmarCancelar() {
    this.enviado.set(true);
    const r = this.cancelar();
    if (!r || !this.motivo.trim()) return;
    this.data.cambiarEstadoReserva(r.id, 'Cancelada', this.motivo.trim());
    this.cancelar.set(null);
    this.toast.mostrar(`Reserva ${r.id} cancelada`, 'info');
  }

  restaurar(r: Reserva) {
    const ocupado = this.data.reservas().some((x) => x.id !== r.id && x.recintoId === r.recintoId && x.fecha === r.fecha && x.hora === r.hora && x.estado !== 'Cancelada');
    if (ocupado) {
      this.toast.mostrar('No se puede restaurar: ese horario ya fue tomado por otra reserva', 'error');
      return;
    }
    this.data.cambiarEstadoReserva(r.id, 'Pendiente');
    this.detalle.set(null);
    this.toast.mostrar(`Reserva ${r.id} restaurada como pendiente`);
  }
}
