import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { Evento } from '../../../shared/models';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';
import { MESES_CORTOS, desdeIso, fechaLarga, hoy } from '../../../core/fechas';

@Component({
  selector: 'app-estudiante-eventos',
  imports: [Modal, Icon],
  templateUrl: './eventos.html',
  styleUrl: './eventos.scss',
})
export class Eventos {
  data = inject(DataService);
  private toast = inject(ToastService);
  fechaLarga = fechaLarga;

  filtro = signal('Todos');
  detalle = signal<Evento | null>(null);

  deportes = computed(() => ['Todos', ...new Set(this.data.eventos().map((e) => e.deporte))]);
  eventos = computed(() =>
    [...this.data.eventos()].filter((e) => this.filtro() === 'Todos' || e.deporte === this.filtro()).sort((a, b) => a.fecha.localeCompare(b.fecha)),
  );

  dia = (f: string) => desdeIso(f).getDate();
  mes = (f: string) => MESES_CORTOS[desdeIso(f).getMonth()];
  faltan(f: string) {
    const d = Math.round((desdeIso(f).getTime() - hoy().getTime()) / 86400000);
    return d === 0 ? 'Hoy' : d === 1 ? 'Manana' : `En ${d} dias`;
  }
  interesa = (e: Evento) => this.data.interesEventos().includes(e.id);

  toggle(e: Evento) {
    const antes = this.interesa(e);
    this.data.toggleInteres(e.id);
    this.toast.mostrar(antes ? `Quitaste ${e.titulo} de tus intereses` : `Te avisaremos antes de ${e.titulo}`, antes ? 'info' : 'ok');
  }
}
