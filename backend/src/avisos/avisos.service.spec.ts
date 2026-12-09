import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { iso, sumarDias, hoy } from '../comun/fechas.js';
import { Correo, ENTIDADES, Evento, Recinto, Reserva, Usuario } from '../entidades.js';
import { AvisosService } from './avisos.service.js';
import { CorreoService } from './correo.service.js';

describe('AvisosService', () => {
  let db: DataSource;
  let avisos: AvisosService;
  let correo: CorreoService;
  let pedro: Usuario;

  const reserva = (datos: Partial<Reserva>) =>
    db.getRepository(Reserva).save({
      id: 'DAE-001', usuarioId: pedro.id, alumno: 'Pedro Porro', rut: '1-9', recintoId: 1,
      fecha: iso(sumarDias(hoy(), 3)), hora: 18, estado: 'Confirmada', motivo: null, creadaEn: '', recordatorioEnviado: false, ...datos,
    } as Reserva);

  beforeEach(async () => {
    db = await new DataSource({ type: 'sqljs', entities: ENTIDADES, synchronize: true }).initialize();
    const config = new ConfigService({ DB_PATH: ':memory:' });
    correo = new CorreoService(config, db.getRepository(Correo));
    avisos = new AvisosService(
      correo, config,
      db.getRepository(Usuario), db.getRepository(Reserva), db.getRepository(Recinto), db.getRepository(Evento), db.getRepository(Correo),
    );
    pedro = await db.getRepository(Usuario).save({
      nombre: 'Pedro Porro', rut: '1-9', correo: 'pedro.porro@alumnos.uta.cl', carrera: null, rol: 'estudiante', claveHash: 'x',
    } as Usuario);
    await db.getRepository(Recinto).save({ id: 1, nombre: 'Gimnasio Azul', tipo: 'Gimnasio Interior', deportes: ['Yoga'], capacidad: 40, estado: 'Disponible', img: '', ubicacion: '' });
  });

  afterEach(() => db.destroy());

  it('las preferencias parten activadas (salvo el resumen) y se pueden guardar', async () => {
    expect(await avisos.preferencias(pedro.id)).toEqual({ correo: true, recordatorio: true, resumen: false });
    await avisos.guardarPreferencias(pedro.id, { correo: false, recordatorio: true, resumen: true });
    expect(await avisos.preferencias(pedro.id)).toEqual({ correo: false, recordatorio: true, resumen: true });
  });

  it('envia un correo cuando la reserva es aprobada o cancelada', async () => {
    const r = await reserva({ motivo: 'Campeonato' });
    await avisos.reservaCambio(r, 'aprobada');
    await avisos.reservaCambio({ ...r, estado: 'Cancelada' }, 'rechazada');
    const [cancelada, aprobada] = await correo.bandeja(pedro.id);
    expect(aprobada).toMatchObject({ asunto: 'Reserva DAE-001 aprobada', para: 'pedro.porro@alumnos.uta.cl', entrega: 'local' });
    expect(aprobada.texto).toContain('Gimnasio Azul');
    expect(cancelada.texto).toContain('Motivo: Campeonato');
  });

  it('no envia nada si el alumno desactivo los avisos por correo', async () => {
    await avisos.guardarPreferencias(pedro.id, { correo: false, recordatorio: true, resumen: false });
    await avisos.reservaCambio(await reserva({}), 'aprobada');
    expect(await correo.bandeja(pedro.id)).toHaveLength(0);
  });

  it('manda el recordatorio una sola vez, dentro de la hora previa', async () => {
    const ahora = new Date();
    ahora.setHours(17, 15, 0, 0);
    await reserva({ fecha: iso(ahora), hora: 18 });
    expect(await avisos.enviarRecordatorios(ahora)).toBe(1);
    expect(await avisos.enviarRecordatorios(ahora)).toBe(0);
    const [r] = await correo.bandeja(pedro.id);
    expect(r).toMatchObject({ tipo: 'recordatorio' });
  });

  it('no recuerda reservas que faltan mas de una hora', async () => {
    const ahora = new Date();
    ahora.setHours(15, 0, 0, 0);
    await reserva({ fecha: iso(ahora), hora: 18 });
    expect(await avisos.enviarRecordatorios(ahora)).toBe(0);
  });

  it('el resumen semanal solo llega a quien lo activo y una vez por semana', async () => {
    expect(await avisos.enviarResumenSemanal(true)).toBe(0);
    await avisos.guardarPreferencias(pedro.id, { correo: true, recordatorio: true, resumen: true });
    expect(await avisos.enviarResumenSemanal(true)).toBe(1);
    expect(await avisos.enviarResumenSemanal(true)).toBe(0);
    const [r] = await correo.bandeja(pedro.id);
    expect(r.texto).toContain('Horas reservadas');
  });
});
