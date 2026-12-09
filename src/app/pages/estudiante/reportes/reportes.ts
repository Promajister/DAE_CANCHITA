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
import { IaService } from '../../../core/ia/ia.service';
import { Clasificacion } from '../../../core/ia/clasificador-incidencias';
import { extraerRecinto } from '../../../core/ia/nlp-reservas';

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
  private ia = inject(IaService);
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
  /** Clasificacion en vivo (IA) mientras el estudiante escribe. */
  sugerencia = signal<Clasificacion | null>(null);
  private recintoElegidoAMano = false;

  alEscribir(texto: string) {
    this.descripcion = texto;
    const t = texto.trim();
    const c = t.length >= 8 ? this.ia.clasificarIncidencia(t) : null;
    this.sugerencia.set(c?.suficiente ? c : null);
    // El PLN detecta el recinto mencionado y lo preselecciona (si el usuario no eligio uno)
    if (!this.recintoElegidoAMano) {
      const id = extraerRecinto(t, this.data.recintos());
      if (id) this.recintoId = id;
    }
  }

  elegirRecinto(id: number | null) {
    this.recintoId = id;
    this.recintoElegidoAMano = true;
  }

  pct(n: number) {
    return Math.round(n * 100);
  }

  horaActual() {
    const d = new Date();
    return `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`;
  }

  errores() {
    return {
      fecha:
        !this.fecha || !this.hora
          ? 'Indica fecha y hora'
          : this.fecha > this.hoy
            ? 'La fecha no puede ser futura'
            : '',
      recinto: !this.recintoId ? 'Selecciona el recinto afectado' : '',
      descripcion:
        this.descripcion.trim().length < 10
          ? 'Describe el problema con al menos 10 caracteres'
          : '',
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

  enviando = signal(false);

  async enviar() {
    this.enviado.set(true);
    const e = this.errores();
    if (e.fecha || e.recinto || e.descripcion || this.enviando()) return;
    const c = this.ia.clasificarIncidencia(this.descripcion.trim());
    this.enviando.set(true);
    let inc: Incidencia;
    try {
      inc = await this.data.reportarIncidencia({
        recintoId: Number(this.recintoId),
        descripcion: this.descripcion.trim(),
        categoria: c.suficiente ? c.categoria : undefined,
        prioridad: c.prioridad,
        confianza: c.confianza,
        fecha: `${this.fecha}T${this.hora}`,
        evidencia: this.archivo() ?? undefined,
      });
    } catch (err) {
      this.toast.mostrar((err as Error).message, 'error');
      return;
    } finally {
      this.enviando.set(false);
    }
    this.toast.mostrar(
      `Reporte ${inc.id} enviado a la DAE · ${inc.categoria ?? 'Sin categoria'}, prioridad ${inc.prioridad}`,
    );
    this.limpiar();
  }

  limpiar() {
    this.fecha = hoyIso();
    this.hora = this.horaActual();
    this.recintoId = null;
    this.descripcion = '';
    this.archivo.set(null);
    this.enviado.set(false);
    this.sugerencia.set(null);
    this.recintoElegidoAMano = false;
  }
}
