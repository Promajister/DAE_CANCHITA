import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../core/data.service';
import { SessionService } from '../../../core/session.service';
import { Icon } from '../../../shared/icon/icon';
import { fechaLarga, hoyIso } from '../../../core/fechas';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, Icon],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private data = inject(DataService);
  usuario = inject(SessionService).usuario;
  hoy = fechaLarga(hoyIso());

  cards = computed(() => {
    const r = this.data.reservas();
    const inc = this.data.incidencias();
    const rec = this.data.recintos();
    const tall = this.data.talleres();
    const llenos = tall.filter((t) => t.secciones.every((s) => s.inscritos >= s.cupos)).length;
    return [
      { titulo: 'Gestion Recintos Deportivos', ruta: 'recintos', icono: 'stadium', chip: `${rec.filter((x) => x.estado !== 'Disponible').length} no disponibles`, grande: true },
      { titulo: 'Gestion de Talleres', ruta: 'talleres', icono: 'users', chip: `${llenos} talleres completos`, grande: true },
      { titulo: 'Gestion de Solicitudes/Reservas', ruta: 'solicitudes', icono: 'calendar-check', chip: `${r.filter((x) => x.estado === 'Pendiente').length} pendientes`, grande: false },
      { titulo: 'Visualizar Dashboard de Metricas', ruta: 'metricas', icono: 'monitor', chip: 'Uso semanal 65%', grande: false },
      { titulo: 'Gestion de Reportes de Incidencias', ruta: 'incidencias', icono: 'file', chip: `${inc.filter((x) => x.estado === 'Pendiente').length} nuevos`, grande: false },
    ];
  });
}
