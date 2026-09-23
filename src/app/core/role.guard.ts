import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from '../shared/models';
import { SessionService } from './session.service';

export function rolGuard(rol: Rol): CanActivateFn {
  return () => {
    const session = inject(SessionService);
    const router = inject(Router);
    const u = session.usuario();
    if (!u) return router.parseUrl('/');
    if (u.rol !== rol) return router.parseUrl(u.rol === 'admin' ? '/admin' : '/estudiante');
    return true;
  };
}
