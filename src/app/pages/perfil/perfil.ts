import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { SessionService } from '../../core/session.service';
import { DataService } from '../../core/data.service';
import { ToastService } from '../../core/toast.service';
import { fechaHora } from '../../core/fechas';

interface Preferencias {
  correo: boolean;
  recordatorio: boolean;
  resumen: boolean;
}

export interface CorreoEnviado {
  id: number;
  para: string;
  asunto: string;
  texto: string;
  tipo: 'reserva' | 'recordatorio' | 'resumen' | 'prueba';
  enviadoEn: string;
  entrega: 'smtp' | 'local';
}

@Component({
  selector: 'app-perfil',
  imports: [FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil {
  private router = inject(Router);
  private toast = inject(ToastService);
  private api = inject(ApiService);
  data = inject(DataService);
  usuario = inject(SessionService).usuario;
  fechaHora = fechaHora;

  tab = input<string>();
  vista = computed(() => (this.tab() === 'config' ? 'config' : 'perfil'));
  esAdmin = computed(() => this.usuario()?.rol === 'admin');
  iniciales = computed(() => (this.usuario()?.nombre ?? '').split(' ').map((p) => p[0]).slice(0, 2).join(''));

  resumen = computed(() => {
    if (this.esAdmin()) {
      return [
        { label: 'Recintos a cargo', valor: this.data.recintos().length },
        { label: 'Solicitudes pendientes', valor: this.data.reservas().filter((r) => r.estado === 'Pendiente').length },
        { label: 'Incidencias abiertas', valor: this.data.incidencias().filter((i) => i.estado !== 'Resuelto').length },
      ];
    }
    return [
      { label: 'Reservas realizadas', valor: this.data.misReservas().length },
      { label: 'Horas esta semana', valor: `${this.data.horasUsadasSemana()}/${this.data.limiteSemanal}` },
      { label: 'Reportes enviados', valor: this.data.misIncidencias().length },
    ];
  });

  config = signal<Preferencias>({ correo: true, recordatorio: true, resumen: false });
  guardando = signal(false);

  /** Bandeja de correos que envio el sistema (avisos, recordatorios, resumenes). */
  correos = signal<CorreoEnviado[]>([]);
  modoCorreo = signal<'smtp' | 'local'>('local');
  abierto = signal<number | null>(null);

  constructor() {
    // Al abrir Configuraciones se cargan las preferencias guardadas y la bandeja
    effect(() => {
      if (this.vista() === 'config' && this.api.activa) void this.cargar();
    });
  }

  async cargar() {
    try {
      const [prefs, bandeja] = await Promise.all([
        this.api.get<Preferencias>('avisos/preferencias'),
        this.api.get<{ modo: 'smtp' | 'local'; correos: CorreoEnviado[] }>('avisos/correos'),
      ]);
      this.config.set(prefs);
      this.correos.set(bandeja.correos);
      this.modoCorreo.set(bandeja.modo);
    } catch (e) {
      this.toast.mostrar((e as Error).message, 'error');
    }
  }

  cambiar(vista: 'perfil' | 'config') {
    this.router.navigate([], { queryParams: vista === 'config' ? { tab: 'config' } : {} });
  }

  set(clave: keyof Preferencias, valor: boolean) {
    this.config.update((c) => ({ ...c, [clave]: valor }));
  }

  async guardar() {
    if (!this.api.activa) {
      this.toast.mostrar('Preferencias guardadas');
      return;
    }
    this.guardando.set(true);
    try {
      this.config.set(await this.api.put<Preferencias>('avisos/preferencias', this.config()));
      this.toast.mostrar('Preferencias guardadas');
    } catch (e) {
      this.toast.mostrar((e as Error).message, 'error');
    } finally {
      this.guardando.set(false);
    }
  }

  async probar() {
    try {
      const c = await this.api.post<CorreoEnviado>('avisos/prueba');
      this.toast.mostrar(`Correo de prueba enviado a ${c.para}`);
      await this.cargar();
      this.abierto.set(c.id);
    } catch (e) {
      this.toast.mostrar((e as Error).message, 'error');
    }
  }

  /** Solo admin: ejecuta ahora las tareas que normalmente corren solas. */
  async ejecutar(tarea: 'recordatorios' | 'resumen-semanal') {
    try {
      const r = await this.api.post<{ enviados: number }>(`avisos/${tarea}`);
      this.toast.mostrar(`${r.enviados} correo(s) enviado(s)`, r.enviados ? 'ok' : 'info');
      await this.cargar();
    } catch (e) {
      this.toast.mostrar((e as Error).message, 'error');
    }
  }

  etiqueta(tipo: CorreoEnviado['tipo']) {
    return { reserva: 'Reserva', recordatorio: 'Recordatorio', resumen: 'Resumen', prueba: 'Prueba' }[tipo];
  }
}
