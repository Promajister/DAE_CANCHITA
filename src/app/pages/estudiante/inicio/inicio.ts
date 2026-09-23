import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../core/data.service';
import { SessionService } from '../../../core/session.service';
import { Icon } from '../../../shared/icon/icon';
import { Badge } from '../../../shared/badge/badge';
import { fechaLarga, rangoHora } from '../../../core/fechas';

@Component({
  selector: 'app-estudiante-inicio',
  imports: [RouterLink, Icon, Badge],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
})
export class Inicio {
  data = inject(DataService);
  usuario = inject(SessionService).usuario;
  fechaLarga = fechaLarga;
  rangoHora = rangoHora;

  proxima = this.data.proximaReserva;
  primerNombre = computed(() => this.usuario()?.nombre.split(' ')[0] ?? 'Estudiante');

  cards = computed(() => {
    const ev = [...this.data.eventos()].sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
    const usadas = this.data.horasUsadasSemana();
    return [
      { titulo: 'Proximos Eventos', texto: ev ? ev.titulo : 'Sin eventos', icono: 'calendar', ruta: 'eventos' },
      { titulo: 'Uso Semanal', texto: `Has utilizado ${usadas}/${this.data.limiteSemanal} horas semanales`, icono: 'chart', ruta: 'uso' },
      { titulo: 'Reservar', texto: 'Reservar infraestructura de la UTA', icono: 'edit', ruta: 'reservas' },
      { titulo: 'Disponibilidad', texto: 'Revisa los horarios libres de cada recinto', icono: 'grid', ruta: 'disponibilidad' },
      { titulo: 'Talleres', texto: 'Inscribete en los talleres deportivos DAE', icono: 'users', ruta: 'talleres' },
      { titulo: 'Reportar Incidencia', texto: 'Avisa de danos o problemas en un recinto', icono: 'alert', ruta: 'reportes' },
    ];
  });
}
