import { TestBed } from '@angular/core/testing';
import { DataService } from './data.service';
import { SessionService } from './session.service';
import { iso, lunesDe, sumarDias, hoy } from './fechas';

describe('DataService', () => {
  let data: DataService;
  let session: SessionService;
  const semanaLibre = iso(sumarDias(lunesDe(hoy()), 14));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    session = TestBed.inject(SessionService);
    session.iniciar('pedro.porro@alumnos.uta.cl', 'estudiante');
    data = TestBed.inject(DataService);
  });

  it('crea una reserva Pendiente con un ID correlativo', () => {
    const antes = data.reservas().length;
    const r = data.crearReserva(1, semanaLibre, 10);
    expect(r.estado).toBe('Pendiente');
    expect(r.id).toMatch(/^DAE-\d{3}$/);
    expect(data.reservas().length).toBe(antes + 1);
    const otra = data.crearReserva(1, semanaLibre, 11);
    expect(Number(otra.id.split('-')[1])).toBe(Number(r.id.split('-')[1]) + 1);
  });

  it('la reserva nueva aparece en misReservas del usuario conectado', () => {
    const r = data.crearReserva(3, semanaLibre, 12);
    expect(data.misReservas().some((x) => x.id === r.id)).toBe(true);
  });

  it('cambia el estado de una reserva y guarda el motivo', () => {
    const r = data.crearReserva(1, semanaLibre, 15);
    data.cambiarEstadoReserva(r.id, 'Cancelada', 'Evento institucional');
    const actual = data.reservas().find((x) => x.id === r.id)!;
    expect(actual.estado).toBe('Cancelada');
    expect(actual.motivo).toBe('Evento institucional');
  });

  it('cuenta las horas de la semana sin incluir reservas canceladas', () => {
    expect(data.horasUsadasSemana(semanaLibre)).toBe(0);
    const a = data.crearReserva(1, semanaLibre, 9);
    data.crearReserva(3, semanaLibre, 10);
    expect(data.horasUsadasSemana(semanaLibre)).toBe(2);
    data.cambiarEstadoReserva(a.id, 'Cancelada');
    expect(data.horasUsadasSemana(semanaLibre)).toBe(1);
  });

  it('marca en la grilla la reserva propia y deja libre el resto', () => {
    data.crearReserva(1, semanaLibre, 8);
    const grilla = data.grilla(1, lunesDe(sumarDias(hoy(), 14)));
    expect(grilla.length).toBe(15);
    expect(grilla[0].length).toBe(7);
    const propia = grilla[0].find((c) => c.fecha === semanaLibre)!;
    expect(propia.estado).toBe('mireserva');
    expect(grilla[1].find((c) => c.fecha === semanaLibre)!.estado).toBe('libre');
  });

  it('un recinto en mantenimiento no tiene bloques libres', () => {
    expect(data.recinto(2)?.estado).toBe('Mantenimiento');
    const celdas = data.grilla(2, lunesDe(sumarDias(hoy(), 14))).flat();
    expect(celdas.every((c) => c.estado === 'mantenimiento')).toBe(true);
  });

  it('bloquear un recinto cambia su estado en el catalogo', () => {
    data.cambiarEstadoRecinto(1, 'Bloqueado');
    expect(data.recinto(1)?.estado).toBe('Bloqueado');
  });

  it('inscribe a un estudiante en un taller y aumenta los inscritos', () => {
    const taller = data.talleres()[0];
    const antes = taller.secciones[0].inscritos;
    data.inscribir(taller.id, taller.secciones[0].id, 'Pedro Porro');
    const actual = data.talleres().find((t) => t.id === taller.id)!;
    expect(actual.secciones[0].inscritos).toBe(antes + 1);
    expect(actual.alumnos).toContain('Pedro Porro');
    expect(data.misTalleres()).toContainEqual({ tallerId: taller.id, seccionId: taller.secciones[0].id });
  });

  it('registra una incidencia Pendiente y su historial al cambiar de estado', () => {
    const inc = data.crearIncidencia({ recintoId: 1, descripcion: 'Arco roto', fecha: iso(hoy()) });
    expect(inc.id).toMatch(/^INC-\d{3}$/);
    expect(inc.estado).toBe('Pendiente');
    data.cambiarEstadoIncidencia(inc.id, 'Resuelto', 'Se cambio el arco');
    const actual = data.incidencias().find((i) => i.id === inc.id)!;
    expect(actual.estado).toBe('Resuelto');
    expect(actual.historial.length).toBe(2);
  });

  it('el limite semanal es de 6 horas', () => {
    expect(data.limiteSemanal).toBe(6);
  });
});
