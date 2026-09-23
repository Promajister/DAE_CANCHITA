import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { SessionService } from '../../../core/session.service';
import { ToastService } from '../../../core/toast.service';
import { Incidencia } from '../../../shared/models';
import { Badge } from '../../../shared/badge/badge';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';
import { fechaHora, hoyIso } from '../../../core/fechas';

@Component({
  selector: 'app-estudiante-reportes',
  imports: [FormsModule, Badge, Modal, Icon],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
})
export class Reportes {
  data = inject(DataService);
  private session = inject(SessionService);
  private toast = inject(ToastService);
  fechaHora = fechaHora;

  nombre = this.session.usuario()?.nombre ?? '';
  fecha = hoyIso();
  hora = this.horaActual();
  recintoId: number | null = null;
  descripcion = '';
  archivo = signal<string | null>(null);
  enviado = signal(false);
  detalle = signal<Incidencia | null>(null);
  hoy = hoyIso();

  horaActual() {
    const d = new Date();
    return `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`;
  }

  errores() {
    return {
      fecha: !this.fecha || !this.hora ? 'Indica fecha y hora' : this.fecha > this.hoy ? 'La fecha no puede ser futura' : '',
      recinto: !this.recintoId ? 'Selecciona el recinto afectado' : '',
      descripcion: this.descripcion.trim().length < 10 ? 'Describe el problema con al menos 10 caracteres' : '',
    };
  }

  adjuntar(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      this.toast.mostrar('El archivo supera los 5 MB', 'error');
      return;
    }
    this.archivo.set(f.name);
  }

  enviar() {
    this.enviado.set(true);
    const e = this.errores();
    if (e.fecha || e.recinto || e.descripcion) return;
    const inc = this.data.crearIncidencia({
      recintoId: Number(this.recintoId),
      descripcion: this.descripcion.trim(),
      fecha: `${this.fecha}T${this.hora}`,
      evidencia: this.archivo() ?? undefined,
    });
    this.toast.mostrar(`Reporte ${inc.id} enviado a la DAE`);
    this.limpiar();
  }

  limpiar() {
    this.fecha = hoyIso();
    this.hora = this.horaActual();
    this.recintoId = null;
    this.descripcion = '';
    this.archivo.set(null);
    this.enviado.set(false);
  }
}
