import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService } from '../../core/session.service';
import { DataService } from '../../core/data.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-perfil',
  imports: [FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil {
  private router = inject(Router);
  private toast = inject(ToastService);
  data = inject(DataService);
  usuario = inject(SessionService).usuario;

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

  config = signal({ correo: true, recordatorio: true, resumen: false });

  cambiar(vista: 'perfil' | 'config') {
    this.router.navigate([], { queryParams: vista === 'config' ? { tab: 'config' } : {} });
  }

  set(clave: 'correo' | 'recordatorio' | 'resumen', valor: boolean) {
    this.config.update((c) => ({ ...c, [clave]: valor }));
  }

  guardar() {
    this.toast.mostrar('Preferencias guardadas');
  }
}
