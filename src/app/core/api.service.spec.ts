import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService, ErrorApi } from './api.service';
import { SessionService } from './session.service';

describe('ErrorApi', () => {
  it('usa el mensaje en español que devuelve el backend', () => {
    const e = ErrorApi.desde(new HttpErrorResponse({ status: 409, error: { message: 'Gimnasio Rojo ya esta reservado a esa hora' } }));
    expect(e).toMatchObject({ status: 409, message: 'Gimnasio Rojo ya esta reservado a esa hora' });
  });

  it('toma el primer error de validacion cuando vienen varios', () => {
    const e = ErrorApi.desde(new HttpErrorResponse({ status: 400, error: { message: ['Indica el motivo del rechazo', 'otro'] } }));
    expect(e.message).toBe('Indica el motivo del rechazo');
  });

  it('explica cuando el backend no esta corriendo', () => {
    expect(ErrorApi.desde(new HttpErrorResponse({ status: 0 })).message).toContain('No se pudo conectar');
  });
});

describe('ApiService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('esta desactivada en las pruebas unitarias (environment de pruebas)', () => {
    expect(TestBed.inject(ApiService).activa).toBe(false);
  });

  it('envia el token JWT de la sesion en cada peticion', async () => {
    const api = TestBed.inject(ApiService);
    TestBed.inject(SessionService).iniciarConToken({ nombre: 'Pedro', rut: '1-9', correo: 'p@alumnos.uta.cl', rol: 'estudiante' }, 'abc.def.ghi');
    const http = TestBed.inject(HttpTestingController);
    const respuesta = api.get<{ ok: boolean }>('recintos');
    const req = http.expectOne((r) => r.url.endsWith('/recintos'));
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc.def.ghi');
    req.flush({ ok: true });
    await expect(respuesta).resolves.toEqual({ ok: true });
    http.verify();
  });

  it('cerrar sesion elimina el token', () => {
    const session = TestBed.inject(SessionService);
    session.iniciarConToken({ nombre: 'Pedro', rut: '1-9', correo: 'p@alumnos.uta.cl', rol: 'estudiante' }, 'tok');
    session.cerrar();
    expect(session.token()).toBeNull();
    expect(localStorage.getItem('dae-canchita-token')).toBeNull();
  });
});
