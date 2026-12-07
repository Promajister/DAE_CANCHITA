import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { IaService } from '../../../core/ia/ia.service';
import { DialogoReservas } from '../../../core/ia/asistente-dialogo';
import { ResultadoNlu } from '../../../core/ia/nlp-reservas';
import { desdeIso, hora, indiceDia, lunesDe } from '../../../core/fechas';
import { Icon } from '../../../shared/icon/icon';

interface Mensaje {
  autor: 'usuario' | 'asistente';
  texto: string;
  sugerencias?: string[];
  nlu?: ResultadoNlu;
}

@Component({
  selector: 'app-estudiante-asistente',
  imports: [FormsModule, Icon],
  templateUrl: './asistente.html',
  styleUrl: './asistente.scss',
})
export class Asistente {
  readonly data = inject(DataService);
  readonly ia = inject(IaService);
  private readonly toast = inject(ToastService);
  private readonly historial = viewChild<ElementRef<HTMLElement>>('historial');
  hora = hora;

  readonly mensajes = signal<Mensaje[]>([
    {
      autor: 'asistente',
      texto:
        '¡Hola! Soy el asistente inteligente de reservas DAE. Escribeme o hablame con lenguaje natural.',
      sugerencias: [
        'Pichanga manana a las 6 de la tarde',
        '¿Que horas hay libres en el Gimnasio Azul hoy?',
        'Mis reservas',
      ],
    },
  ]);
  readonly errorVoz = signal('');
  readonly mostrarAnalisis = signal(true);
  entrada = '';

  /** Adaptador entre el dialogo (independiente de Angular) y el DataService del sistema. */
  readonly dialogo = new DialogoReservas({
    recintos: () => this.data.recintos(),
    estadoBloque: (recintoId, fecha, h) => {
      const fila = this.data.grilla(recintoId, lunesDe(desdeIso(fecha)))[h - 8];
      return fila?.[indiceDia(fecha)]?.estado ?? 'mantenimiento';
    },
    motivoRechazo: (fecha, h) => {
      const choque = this.data
        .misReservas()
        .find(
          (r) =>
            r.fecha === fecha &&
            r.hora === h &&
            (r.estado === 'Pendiente' || r.estado === 'Confirmada'),
        );
      if (choque)
        return `Ya tienes una reserva en ${this.data.nombreRecinto(choque.recintoId)} a esa misma hora (${choque.id}).`;
      if (this.data.horasUsadasSemana(fecha) >= this.data.limiteSemanal)
        return `Llegaste al limite de ${this.data.limiteSemanal} horas semanales. Elige otra semana.`;
      return '';
    },
    crearReserva: (recintoId, fecha, h) => {
      const r = this.data.crearReserva(recintoId, fecha, h);
      this.toast.mostrar(`Solicitud ${r.id} enviada. Queda pendiente de aprobacion DAE`);
      return r.id;
    },
    misReservas: () => this.data.misReservas(),
  });

  enviar(texto = this.entrada) {
    const t = texto.trim();
    if (!t) return;
    const r = this.dialogo.procesar(t);
    this.mensajes.update((l) => [
      ...l,
      { autor: 'usuario', texto: t, nlu: r.nlu },
      { autor: 'asistente', texto: r.texto, sugerencias: r.sugerencias },
    ]);
    this.entrada = '';
    queueMicrotask(() => {
      const el = this.historial()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  async dictar() {
    this.errorVoz.set('');
    try {
      const texto = await this.ia.escuchar();
      if (texto) this.enviar(texto);
      else this.errorVoz.set('No se detecto voz. Intenta de nuevo.');
    } catch (e) {
      this.errorVoz.set((e as Error).message);
    }
  }

  reiniciar() {
    this.dialogo.reiniciar();
    this.mensajes.update((l) => [
      ...l,
      { autor: 'asistente', texto: 'Conversacion reiniciada. ¿Que necesitas reservar?' },
    ]);
  }
}
