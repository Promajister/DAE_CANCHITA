import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface DashboardCard {
  titulo: string;
  ruta: string;
  icono: string;
}

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  cards: DashboardCard[] = [
    { titulo: 'Gestion Recintos Deportivos', ruta: 'recintos', icono: '🏟️' },
    { titulo: 'Gestion de Talleres', ruta: 'talleres', icono: '🧑‍🤝‍🧑' },
    { titulo: 'Gestion de Solicitudes/Reservas', ruta: 'solicitudes', icono: '📅' },
    { titulo: 'Visualizar Dashboard de Metricas', ruta: 'metricas', icono: '📊' },
    { titulo: 'Gestion de Reportes de Incidencias', ruta: 'incidencias', icono: '📋' },
  ];
}
