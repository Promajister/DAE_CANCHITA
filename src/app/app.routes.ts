import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { AdminLayout } from './layouts/admin-layout/admin-layout';
import { EstudianteLayout } from './layouts/estudiante-layout/estudiante-layout';
import { Dashboard } from './pages/admin/dashboard/dashboard';
import { Recintos } from './pages/admin/recintos/recintos';
import { AdminTalleres } from './pages/admin/talleres/talleres';
import { Solicitudes } from './pages/admin/solicitudes/solicitudes';
import { Metricas } from './pages/admin/metricas/metricas';
import { Incidencias } from './pages/admin/incidencias/incidencias';
import { Inicio } from './pages/estudiante/inicio/inicio';
import { Reservas } from './pages/estudiante/reservas/reservas';
import { Disponibilidad } from './pages/estudiante/disponibilidad/disponibilidad';
import { Reportes } from './pages/estudiante/reportes/reportes';
import { Eventos } from './pages/estudiante/eventos/eventos';
import { Uso } from './pages/estudiante/uso/uso';
import { EstudianteTalleres } from './pages/estudiante/talleres/talleres';

export const routes: Routes = [
  { path: '', component: Login },
  {
    path: 'admin',
    component: AdminLayout,
    children: [
      { path: '', component: Dashboard },
      { path: 'recintos', component: Recintos },
      { path: 'talleres', component: AdminTalleres },
      { path: 'solicitudes', component: Solicitudes },
      { path: 'metricas', component: Metricas },
      { path: 'incidencias', component: Incidencias },
    ],
  },
  {
    path: 'estudiante',
    component: EstudianteLayout,
    children: [
      { path: '', component: Inicio },
      { path: 'reservas', component: Reservas },
      { path: 'disponibilidad', component: Disponibilidad },
      { path: 'reportes', component: Reportes },
      { path: 'eventos', component: Eventos },
      { path: 'uso', component: Uso },
      { path: 'talleres', component: EstudianteTalleres },
    ],
  },
  { path: '**', redirectTo: '' },
];
