import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LIMITE_HORAS_SEMANA, hoy, iso, lunesDe, sumarDias } from '../comun/fechas.js';
import type { UsuarioToken } from '../comun/tipos.js';
import { Bloqueo, ENTIDADES, Recinto, Reserva } from '../entidades.js';
import { ReservasService } from './reservas.service.js';

const pedro: UsuarioToken = { sub: 1, nombre: 'Pedro Porro', rut: '20.456.789-1', correo: 'p@alumnos.uta.cl', rol: 'estudiante' };
const ana: UsuarioToken = { sub: 2, nombre: 'Ana Soto', rut: '19.111.222-3', correo: 'a@alumnos.uta.cl', rol: 'estudiante' };
const admin: UsuarioToken = { sub: 9, nombre: 'Admin DAE', rut: '12.345.678-5', correo: 'admin@uta.cl', rol: 'admin' };

/** Una fecha de la proxima semana (siempre futura y dentro del rango reservable). */
const proxima = (dia = 0) => iso(sumarDias(lunesDe(hoy()), 7 + dia));

describe('ReservasService (reglas RF-05)', () => {
  let db: DataSource;
  let servicio: ReservasService;

  beforeEach(async () => {
    db = await new DataSource({ type: 'sqljs', entities: ENTIDADES, synchronize: true }).initialize();
    await db.getRepository(Recinto).save([
      { id: 1, nombre: 'Gimnasio Azul', tipo: 'Gimnasio Interior', deportes: ['Voleibol'], capacidad: 40, estado: 'Disponible', img: '', ubicacion: '' },
      { id: 2, nombre: 'Cancha de Tenis', tipo: 'Cancha Exterior', deportes: ['Tenis'], capacidad: 4, estado: 'Mantenimiento', img: '', ubicacion: '' },
    ]);
    servicio = new ReservasService(db.getRepository(Reserva), db.getRepository(Recinto), db.getRepository(Bloqueo));
  });

  afterEach(() => db.destroy());

  it('crea una solicitud Pendiente con correlativo DAE-xxx', async () => {
    const r = await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    expect(r).toMatchObject({ id: 'DAE-001', estado: 'Pendiente', alumno: 'Pedro Porro', hora: 18 });
    const r2 = await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 19 });
    expect(r2.id).toBe('DAE-002');
  });

  it('rechaza un recinto en mantenimiento', async () => {
    await expect(servicio.crear(pedro, { recintoId: 2, fecha: proxima(), hora: 10 })).rejects.toThrow(BadRequestException);
  });

  it('rechaza horarios pasados y fuera de las semanas reservables', async () => {
    await expect(servicio.crear(pedro, { recintoId: 1, fecha: iso(sumarDias(hoy(), -1)), hora: 10 })).rejects.toThrow('ya paso');
    await expect(servicio.crear(pedro, { recintoId: 1, fecha: iso(sumarDias(hoy(), 60)), hora: 10 })).rejects.toThrow('Solo se puede reservar hasta');
  });

  it('rechaza fechas imposibles', async () => {
    await expect(servicio.crear(pedro, { recintoId: 1, fecha: '2026-02-31', hora: 10 })).rejects.toThrow('Fecha invalida');
  });

  it('no permite reservar un bloque cerrado por mantencion', async () => {
    await db.getRepository(Bloqueo).save({ recintoId: 1, fecha: proxima(), hora: 9, motivo: 'Limpieza' });
    await expect(servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 9 })).rejects.toThrow('mantencion');
  });

  it('no permite dos reservas activas en el mismo bloque', async () => {
    await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    await expect(servicio.crear(ana, { recintoId: 1, fecha: proxima(), hora: 18 })).rejects.toThrow(ConflictException);
  });

  it('un bloque cancelado vuelve a quedar disponible', async () => {
    const r = await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    await servicio.cancelar(pedro, r.id);
    await expect(servicio.crear(ana, { recintoId: 1, fecha: proxima(), hora: 18 })).resolves.toMatchObject({ estado: 'Pendiente' });
  });

  it(`aplica el limite de ${LIMITE_HORAS_SEMANA} horas semanales por estudiante`, async () => {
    for (let h = 0; h < LIMITE_HORAS_SEMANA; h++) await servicio.crear(pedro, { recintoId: 1, fecha: proxima(h % 7), hora: 8 + h });
    await expect(servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 20 })).rejects.toThrow('limite');
    expect(await servicio.horasUsadasSemana(pedro.sub, proxima())).toBe(LIMITE_HORAS_SEMANA);
  });

  it('flujo admin: aprobar, rechazar con motivo y reactivar', async () => {
    const r = await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    expect((await servicio.aprobar(r.id)).estado).toBe('Confirmada');
    await expect(servicio.aprobar(r.id)).rejects.toThrow('Solo se aprueban');
    const rechazada = await servicio.rechazar(r.id, '  Campeonato  ');
    expect(rechazada).toMatchObject({ estado: 'Cancelada', motivo: 'Campeonato' });
    expect(await servicio.reactivar(r.id)).toMatchObject({ estado: 'Pendiente', motivo: null });
  });

  it('no reactiva si otro alumno ya tomo el bloque', async () => {
    const r = await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    await servicio.rechazar(r.id, 'Motivo');
    await servicio.crear(ana, { recintoId: 1, fecha: proxima(), hora: 18 });
    await expect(servicio.reactivar(r.id)).rejects.toThrow('ya fue tomado');
  });

  it('un estudiante no puede ver ni cancelar reservas ajenas', async () => {
    const r = await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    await expect(servicio.obtener(r.id, ana)).rejects.toThrow(ForbiddenException);
    await expect(servicio.cancelar(ana, r.id)).rejects.toThrow(ForbiddenException);
    await expect(servicio.obtener(r.id, admin)).resolves.toBeTruthy();
  });

  it('listar: el estudiante ve solo las suyas y el admin todas', async () => {
    await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    await servicio.crear(ana, { recintoId: 1, fecha: proxima(), hora: 19 });
    expect(await servicio.listar(pedro)).toHaveLength(1);
    expect(await servicio.listar(admin)).toHaveLength(2);
    expect(await servicio.listar(admin, { q: 'ana' })).toHaveLength(1);
  });

  it('cierra reservas vencidas: Confirmada → Finalizada y Pendiente → Cancelada', async () => {
    const ayer = iso(sumarDias(hoy(), -1));
    const base = { usuarioId: 1, alumno: 'Pedro', rut: 'x', recintoId: 1, fecha: ayer, motivo: null, creadaEn: ayer };
    await db.getRepository(Reserva).save([
      { ...base, id: 'DAE-050', hora: 10, estado: 'Confirmada' as const },
      { ...base, id: 'DAE-051', hora: 11, estado: 'Pendiente' as const },
    ]);
    await servicio.cerrarVencidas();
    const [a, b] = await db.getRepository(Reserva).find({ order: { id: 'ASC' } });
    expect(a.estado).toBe('Finalizada');
    expect(b).toMatchObject({ estado: 'Cancelada', motivo: 'No fue aprobada a tiempo' });
  });

  it('grilla de disponibilidad marca libre, reservado, mireserva y mantenimiento', async () => {
    await db.getRepository(Bloqueo).save({ recintoId: 1, fecha: proxima(1), hora: 8, motivo: '' });
    await servicio.crear(pedro, { recintoId: 1, fecha: proxima(), hora: 18 });
    await servicio.crear(ana, { recintoId: 1, fecha: proxima(), hora: 19 });
    const g = await servicio.disponibilidad(1, proxima(), pedro.sub);
    const celda = (fecha: string, hora: number) => g.celdas.flat().find((c) => c.fecha === fecha && c.hora === hora)!;
    expect(g.fechas).toHaveLength(7);
    expect(celda(proxima(), 18).estado).toBe('mireserva');
    expect(celda(proxima(), 19).estado).toBe('reservado');
    expect(celda(proxima(1), 8).estado).toBe('mantenimiento');
    expect(celda(proxima(), 10).estado).toBe('libre');
  });
});
