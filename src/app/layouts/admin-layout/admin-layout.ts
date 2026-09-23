import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../../shared/header/header';
import { NavTabs, Tab } from '../../shared/nav-tabs/nav-tabs';
import { Toasts } from '../../shared/toast/toast';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, Header, NavTabs, Toasts],
  template: `
    <app-header role="Admin" homeLink="/admin" />
    <app-nav-tabs [tabs]="tabs" />
    <main><router-outlet /></main>
    <app-toasts />
  `,
})
export class AdminLayout {
  tabs: Tab[] = [
    { label: 'Inicio', ruta: '/admin', icon: 'home', exacto: true },
    { label: 'Recintos', ruta: '/admin/recintos', icon: 'stadium' },
    { label: 'Talleres', ruta: '/admin/talleres', icon: 'users' },
    { label: 'Solicitudes', ruta: '/admin/solicitudes', icon: 'calendar-check' },
    { label: 'Metricas', ruta: '/admin/metricas', icon: 'chart' },
    { label: 'Incidencias', ruta: '/admin/incidencias', icon: 'clipboard' },
  ];
}
