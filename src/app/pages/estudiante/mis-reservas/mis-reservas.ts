import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { Reserva } from '../../../shared/models';
import { Badge } from '../../../shared/badge/badge';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';
import { fechaCorta, fechaLarga, rangoHora, yaPaso } from '../../../core/fechas';

@Component({
  selector: 'app-mis-reservas',
  imports: [FormsModule, RouterLink, Badge, Modal, Icon],
  templateUrl: './mis-reservas.html',
  styleUrl: './mis-reservas.scss',
})
export class MisReservas {
  data = inject(DataService);
  private toast = inject(ToastService);
  fechaLarga = fechaLarga;
  fechaCorta = fechaCorta;
  rangoHora = rangoHora;

  filtro = signal<'Activas' | 'Historial'>('Activas');
  selId = signal<string | null>(null);
  motivo = '';
  enviado = signal(false);
  confirmar = signal(false);

  esActiva = (r: Reserva) => (r.estado === 'Pendiente' || r.estado === 'Confirmada') && !yaPaso(r.fecha, r.hora);

  activas = computed(() => this.data.misReservas().filter(this.esActiva).reverse());
  historial = computed(() => this.data.misReservas().filter((r) => !this.esActiva(r)));
  lista = computed(() => (this.filtro() === 'Activas' ? this.activas() : this.historial()));

  seleccionada = computed(() => {
    const id = this.selId();
    return this.data.misReservas().find((r) => r.id === id) ?? this.lista()[0] ?? null;
  });

  etiqueta(r: Reserva) {
    return this.esActiva(r) ? (r.estado === 'Pendiente' ? 'Pendiente' : 'Activa') : r.estado;
  }

  elegir(r: Reserva) {
    this.selId.set(r.id);
    this.motivo = '';
    this.enviado.set(false);
  }

  cambiarFiltro(f: 'Activas' | 'Historial') {
    this.filtro.set(f);
    this.selId.set(null);
  }

  pedirCancelar() {
    this.enviado.set(true);
    if (!this.motivo.trim()) return;
    this.confirmar.set(true);
  }

  cancelar() {
    const r = this.seleccionada();
    if (!r) return;
    this.data.cambiarEstadoReserva(r.id, 'Cancelada', this.motivo.trim());
    this.confirmar.set(false);
    this.motivo = '';
    this.enviado.set(false);
    this.toast.mostrar(`Reserva ${r.id} cancelada. El horario quedo libre`, 'info');
  }
}
