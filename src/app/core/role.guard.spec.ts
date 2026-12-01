import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { rolGuard } from './role.guard';
import { SessionService } from './session.service';

describe('rolGuard', () => {
  let session: SessionService;
  let router: Router;

  const ejecutar = (rol: 'admin' | 'estudiante') =>
    TestBed.runInInjectionContext(() => rolGuard(rol)({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
  });

  it('sin sesion redirige al login', () => {
    const r = ejecutar('estudiante') as UrlTree;
    expect(router.serializeUrl(r)).toBe('/');
  });

  it('permite el acceso cuando el rol coincide', () => {
    session.iniciar('pedro@alumnos.uta.cl', 'estudiante');
    expect(ejecutar('estudiante')).toBe(true);
  });

  it('un estudiante que intenta entrar a admin vuelve a su vista', () => {
    session.iniciar('pedro@alumnos.uta.cl', 'estudiante');
    expect(router.serializeUrl(ejecutar('admin') as UrlTree)).toBe('/estudiante');
  });

  it('un admin que intenta entrar a estudiante vuelve al panel', () => {
    session.iniciar('admin@uta.cl', 'admin');
    expect(router.serializeUrl(ejecutar('estudiante') as UrlTree)).toBe('/admin');
  });

  it('cerrar sesion borra el usuario guardado', () => {
    session.iniciar('pedro@alumnos.uta.cl', 'estudiante');
    expect(localStorage.getItem('dae-canchita-sesion')).not.toBeNull();
    session.cerrar();
    expect(session.usuario()).toBeNull();
    expect(localStorage.getItem('dae-canchita-sesion')).toBeNull();
  });
});
