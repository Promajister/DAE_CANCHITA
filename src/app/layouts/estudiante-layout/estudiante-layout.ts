import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../../shared/header/header';
import { NavTabs, Tab } from '../../shared/nav-tabs/nav-tabs';
import { Toasts } from '../../shared/toast/toast';

@Component({
  selector: 'app-estudiante-layout',
  imports: [RouterOutlet, Header, NavTabs, Toasts],
  template: `
    <app-header role="Estudiante" homeLink="/estudiante" />
    <app-nav-tabs [tabs]="tabs" />
    <main><router-outlet /></main>
    <app-toasts />
  `,
})
export class EstudianteLayout {
  tabs: Tab[] = [
    { label: 'Inicio', ruta: '/estudiante', icon: 'home', exacto: true },
    { label: 'Reservar', ruta: '/estudiante/reservas', icon: 'edit' },
    { label: 'Asistente IA', ruta: '/estudiante/asistente', icon: 'chat' },
    { label: 'Disponibilidad', ruta: '/estudiante/disponibilidad', icon: 'grid' },
    { label: 'Mis Reservas', ruta: '/estudiante/mis-reservas', icon: 'calendar-check' },
    { label: 'Talleres', ruta: '/estudiante/talleres', icon: 'users' },
    { label: 'Reportar', ruta: '/estudiante/reportes', icon: 'alert' },
    { label: 'Eventos', ruta: '/estudiante/eventos', icon: 'calendar' },
    { label: 'Mi Uso', ruta: '/estudiante/uso', icon: 'chart' },
  ];
}
