import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { Celda } from '../../../shared/models';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';
import { Badge } from '../../../shared/badge/badge';
import { DIAS, HORAS, desdeIso, fechaLarga, hora, hoy, hoyIso, iso, lunesDe, rangoHora, rangoSemana, sumarDias } from '../../../core/fechas';

@Component({
  selector: 'app-estudiante-disponibilidad',
  imports: [FormsModule, RouterLink, Modal, Icon, Badge],
  templateUrl: './disponibilidad.html',
  styleUrl: './disponibilidad.scss',
})
export class Disponibilidad {
  data = inject(DataService);
  private toast = inject(ToastService);
  private router = inject(Router);
  hora = hora;
  rangoHora = rangoHora;
  fechaLarga = fechaLarga;

  recinto = input<string>();

  recintoId = signal(1);
  semana = signal(0);
  seleccion = signal<Celda | null>(null);
  modal = signal(false);
  creada = signal<string | null>(null);
  enviando = signal(false);

  horas = HORAS;
  hoy = hoyIso();
  lunes = computed(() => sumarDias(lunesDe(hoy()), this.semana() * 7));
  rango = computed(() => rangoSemana(this.lunes()));
  dias = computed(() =>
    DIAS.map((d, i) => {
      const f = sumarDias(this.lunes(), i);
      return { nombre: d, numero: f.getDate(), fecha: iso(f) };
    }),
  );
  grilla = computed(() => this.data.grilla(this.recintoId(), this.lunes()));
  recintoActual = computed(() => this.data.recinto(this.recintoId()));
  libres = computed(() => this.grilla().flat().filter((c) => c.estado === 'libre').length);

  usadas = computed(() => {
    const s = this.seleccion();
    return this.data.horasUsadasSemana(s ? s.fecha : iso(this.lunes()));
  });
  choque = computed(() => {
    const s = this.seleccion();
    if (!s) return null;
    return this.data.misReservas().find((r) => r.fecha === s.fecha && r.hora === s.hora && (r.estado === 'Pendiente' || r.estado === 'Confirmada')) ?? null;
  });
  bloqueo = computed(() => {
    if (this.choque()) return `Ya tienes una reserva en ${this.data.nombreRecinto(this.choque()!.recintoId)} a esa misma hora.`;
    if (this.usadas() >= this.data.limiteSemanal) return `Llegaste al limite de ${this.data.limiteSemanal} horas semanales. Cancela una reserva o elige otra semana.`;
    return '';
  });

  constructor() {
    effect(() => {
      const id = Number(this.recinto());
      if (id && this.data.recinto(id)) this.recintoId.set(id);
    });
  }

  cambiarRecinto(id: number) {
    this.recintoId.set(Number(id));
    this.seleccion.set(null);
    this.router.navigate([], { queryParams: { recinto: id }, replaceUrl: true });
  }

  moverSemana(n: number) {
    this.semana.update((s) => Math.min(3, Math.max(0, s + n)));
    this.seleccion.set(null);
  }

  elegir(c: Celda) {
    if (c.estado !== 'libre') return;
    this.seleccion.set(c);
    this.creada.set(null);
    this.modal.set(true);
  }

  esSeleccionada(c: Celda) {
    const s = this.seleccion();
    return !!s && s.fecha === c.fecha && s.hora === c.hora;
  }

  titulo(c: Celda): string {
    switch (c.estado) {
      case 'libre': return 'Click para reservar';
      case 'reservado': return 'Ocupado';
      case 'mantenimiento': return 'En mantenimiento';
      case 'mireserva': return `Mi reserva (${c.reserva?.estado})`;
      default: return 'Horario pasado';
    }
  }

  async confirmar() {
    const s = this.seleccion();
    if (!s || this.bloqueo() || this.enviando()) return;
    this.enviando.set(true);
    try {
      const r = await this.data.solicitarReserva(this.recintoId(), s.fecha, s.hora);
      this.creada.set(r.id);
      this.toast.mostrar(`Solicitud ${r.id} enviada. Queda pendiente de aprobacion DAE`);
    } catch (e) {
      this.toast.mostrar((e as Error).message, 'error');
      this.modal.set(false);
    } finally {
      this.enviando.set(false);
    }
  }

  cerrarModal() {
    this.modal.set(false);
    if (this.creada()) this.seleccion.set(null);
  }

  esHoy(fecha: string) {
    return fecha === this.hoy;
  }

  fechaSel = computed(() => {
    const s = this.seleccion();
    return s ? fechaLarga(s.fecha) : '';
  });

  diaCorto(fecha: string) {
    return desdeIso(fecha).getDate();
  }
}
