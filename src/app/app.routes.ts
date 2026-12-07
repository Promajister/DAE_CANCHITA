import { Routes } from '@angular/router';
import { rolGuard } from './core/role.guard';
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
import { MisReservas } from './pages/estudiante/mis-reservas/mis-reservas';
import { Reportes } from './pages/estudiante/reportes/reportes';
import { Eventos } from './pages/estudiante/eventos/eventos';
import { Uso } from './pages/estudiante/uso/uso';
import { EstudianteTalleres } from './pages/estudiante/talleres/talleres';
import { Perfil } from './pages/perfil/perfil';
import { Asistente } from './pages/estudiante/asistente/asistente';

export const routes: Routes = [
  { path: '', component: Login, title: 'Ingresar | Campus Code Solutions' },
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [rolGuard('admin')],
    children: [
      { path: '', component: Dashboard, title: 'Inicio | Admin DAE' },
      { path: 'recintos', component: Recintos, title: 'Recintos | Admin DAE' },
      { path: 'talleres', component: AdminTalleres, title: 'Talleres | Admin DAE' },
      { path: 'solicitudes', component: Solicitudes, title: 'Solicitudes | Admin DAE' },
      { path: 'metricas', component: Metricas, title: 'Metricas | Admin DAE' },
      { path: 'incidencias', component: Incidencias, title: 'Incidencias | Admin DAE' },
      { path: 'perfil', component: Perfil, title: 'Perfil | Admin DAE' },
    ],
  },
  {
    path: 'estudiante',
    component: EstudianteLayout,
    canActivate: [rolGuard('estudiante')],
    children: [
      { path: '', component: Inicio, title: 'Inicio | Campus Code Solutions' },
      { path: 'reservas', component: Reservas, title: 'Reservar | Campus Code Solutions' },
      { path: 'asistente', component: Asistente, title: 'Asistente IA | Campus Code Solutions' },
      { path: 'disponibilidad', component: Disponibilidad, title: 'Disponibilidad | Campus Code Solutions' },
      { path: 'mis-reservas', component: MisReservas, title: 'Mis Reservas | Campus Code Solutions' },
      { path: 'talleres', component: EstudianteTalleres, title: 'Talleres | Campus Code Solutions' },
      { path: 'reportes', component: Reportes, title: 'Reportar Incidencia | Campus Code Solutions' },
      { path: 'eventos', component: Eventos, title: 'Eventos | Campus Code Solutions' },
      { path: 'uso', component: Uso, title: 'Mi Uso | Campus Code Solutions' },
      { path: 'perfil', component: Perfil, title: 'Perfil | Campus Code Solutions' },
    ],
  },
  { path: '**', redirectTo: '' },
];
