import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Login } from './login';
import { SessionService } from '../../core/session.service';

describe('Login', () => {
  let comp: Login;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [Login], providers: [provideRouter([])] }).compileComponents();
    comp = TestBed.createComponent(Login).componentInstance;
  });

  it('exige correo con formato valido', () => {
    comp.correo = '';
    expect(comp.errorCorreo()).toBe('Ingresa tu correo');
    comp.correo = 'pedro.uta.cl';
    expect(comp.errorCorreo()).toBe('El correo no tiene un formato valido');
    comp.correo = 'pedro@alumnos.uta.cl';
    expect(comp.errorCorreo()).toBe('');
  });

  it('exige contraseña de al menos 4 caracteres', () => {
    comp.contrasena = '';
    expect(comp.errorClave()).toBe('Ingresa tu contraseña');
    comp.contrasena = '123';
    expect(comp.errorClave()).toBe('La contraseña debe tener al menos 4 caracteres');
    comp.contrasena = '1234';
    expect(comp.errorClave()).toBe('');
  });

  it('no inicia sesion si el formulario es invalido', () => {
    comp.ingresar();
    expect(comp.enviado()).toBe(true);
    expect(comp.cargando()).toBe(false);
  });

  it('inicia sesion como admin y navega al panel', async () => {
    vi.useFakeTimers();
    const router = TestBed.inject(Router);
    const nav = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    comp.correo = 'Admin@UTA.cl ';
    comp.contrasena = 'clave1234';
    comp.ingresar();
    vi.advanceTimersByTime(500);
    vi.useRealTimers();
    const u = TestBed.inject(SessionService).usuario();
    expect(u?.rol).toBe('admin');
    expect(u?.correo).toBe('admin@uta.cl');
    expect(nav).toHaveBeenCalledWith('/admin');
  });

  it('un correo de alumno entra a la vista de estudiante (el rol lo define la cuenta)', async () => {
    vi.useFakeTimers();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    comp.correo = 'pedro.porro@alumnos.uta.cl';
    comp.contrasena = 'clave1234';
    comp.ingresar();
    vi.advanceTimersByTime(500);
    vi.useRealTimers();
    expect(TestBed.inject(SessionService).usuario()?.rol).toBe('estudiante');
    expect(nav).toHaveBeenCalledWith('/estudiante');
  });
});
