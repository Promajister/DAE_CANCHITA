import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { iso, lunesDe, hoy, sumarDias } from '../src/comun/fechas.js';
import { configurar } from '../src/configurar.js';

/**
 * Pruebas end-to-end de la API: levantan la aplicacion completa sobre una
 * base SQLite en memoria con los datos de demostracion.
 */
describe('API DAE Canchita (e2e)', () => {
  let app: INestApplication<App>;
  let tokenAlumno: string;
  let tokenAdmin: string;
  const fecha = iso(sumarDias(lunesDe(hoy()), 9)); // miercoles de la proxima semana

  const login = async (correo: string, rol?: string) =>
    (await request(app.getHttpServer()).post('/api/auth/login').send({ correo, contrasena: 'clave1234', rol }).expect(200)).body.token as string;

  beforeAll(async () => {
    process.env.DB_PATH = ':memory:';
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configurar(modulo.createNestApplication());
    await app.init();
    tokenAlumno = await login('pedro.porro@alumnos.uta.cl');
    tokenAdmin = await login('admin@uta.cl', 'admin');
  });

  afterAll(() => app.close());

  const como = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('GET /api/salud es publico', () => request(app.getHttpServer()).get('/api/salud').expect(200).expect((r) => expect(r.body.estado).toBe('ok')));

  describe('Autenticacion', () => {
    it('rechaza credenciales invalidas', () =>
      request(app.getHttpServer()).post('/api/auth/login').send({ correo: 'admin@uta.cl', contrasena: 'mala1234' }).expect(401));

    it('rechaza entrar como admin con una cuenta de estudiante', () =>
      request(app.getHttpServer()).post('/api/auth/login').send({ correo: 'pedro.porro@alumnos.uta.cl', contrasena: 'clave1234', rol: 'admin' }).expect(401));

    it('exige token en las rutas protegidas', () => request(app.getHttpServer()).get('/api/recintos').expect(401));

    it('registra un estudiante con correo institucional y valida el formato', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/registro')
        .send({ nombre: 'Nueva Alumna', rut: '21.222.333-4', correo: 'nueva@gmail.com', contrasena: 'segura1234' })
        .expect(400);
      const r = await request(app.getHttpServer())
        .post('/api/auth/registro')
        .send({ nombre: 'Nueva Alumna', rut: '21.222.333-4', correo: 'nueva@alumnos.uta.cl', contrasena: 'segura1234' })
        .expect(201);
      expect(r.body.usuario).toMatchObject({ rol: 'estudiante', correo: 'nueva@alumnos.uta.cl' });
      expect(r.body.usuario.claveHash).toBeUndefined();
    });

    it('GET /api/auth/perfil devuelve al usuario del token', async () => {
      const r = await request(app.getHttpServer()).get('/api/auth/perfil').set(como(tokenAlumno)).expect(200);
      expect(r.body.nombre).toBe('Pedro Porro');
    });
  });

  describe('Recintos', () => {
    it('lista los 6 recintos sembrados', async () => {
      const r = await request(app.getHttpServer()).get('/api/recintos').set(como(tokenAlumno)).expect(200);
      expect(r.body).toHaveLength(6);
    });

    it('solo el admin puede cambiar el estado de un recinto', async () => {
      await request(app.getHttpServer()).patch('/api/recintos/5/estado').set(como(tokenAlumno)).send({ estado: 'Mantenimiento' }).expect(403);
      await request(app.getHttpServer()).patch('/api/recintos/5/estado').set(como(tokenAdmin)).send({ estado: 'Disponible' }).expect(200);
    });

    it('valida el cuerpo de la peticion', () =>
      request(app.getHttpServer()).patch('/api/recintos/5/estado').set(como(tokenAdmin)).send({ estado: 'Roto' }).expect(400));
  });

  describe('Flujo de reserva completo', () => {
    let id: string;

    it('el estudiante solicita un bloque libre', async () => {
      const r = await request(app.getHttpServer()).post('/api/reservas').set(como(tokenAlumno)).send({ recintoId: 6, fecha, hora: 21 }).expect(201);
      expect(r.body.estado).toBe('Pendiente');
      id = r.body.id;
    });

    it('el mismo bloque ya no se puede pedir (409)', () =>
      request(app.getHttpServer()).post('/api/reservas').set(como(tokenAlumno)).send({ recintoId: 6, fecha, hora: 21 }).expect(409));

    it('rechaza horas fuera del horario de atencion (400)', () =>
      request(app.getHttpServer()).post('/api/reservas').set(como(tokenAlumno)).send({ recintoId: 6, fecha, hora: 23 }).expect(400));

    it('la grilla muestra el bloque como "mireserva"', async () => {
      const r = await request(app.getHttpServer()).get(`/api/recintos/6/disponibilidad?desde=${fecha}`).set(como(tokenAlumno)).expect(200);
      const celda = r.body.celdas.flat().find((c: { fecha: string; hora: number }) => c.fecha === fecha && c.hora === 21);
      expect(celda).toMatchObject({ estado: 'mireserva', reservaId: id });
    });

    it('el estudiante no puede aprobar (403) y el admin si', async () => {
      await request(app.getHttpServer()).patch(`/api/reservas/${id}/aprobar`).set(como(tokenAlumno)).expect(403);
      const r = await request(app.getHttpServer()).patch(`/api/reservas/${id}/aprobar`).set(como(tokenAdmin)).expect(200);
      expect(r.body.estado).toBe('Confirmada');
    });

    it('el admin rechaza con motivo y el estudiante lo ve en sus reservas', async () => {
      await request(app.getHttpServer()).patch(`/api/reservas/${id}/rechazar`).set(como(tokenAdmin)).send({ motivo: 'Campeonato' }).expect(200);
      const r = await request(app.getHttpServer()).get('/api/reservas').set(como(tokenAlumno)).expect(200);
      expect(r.body.find((x: { id: string }) => x.id === id)).toMatchObject({ estado: 'Cancelada', motivo: 'Campeonato' });
    });

    it('el alumno recibe un correo por la aprobacion y por el rechazo', async () => {
      const r = await request(app.getHttpServer()).get('/api/avisos/correos').set(como(tokenAlumno)).expect(200);
      expect(r.body.modo).toBe('local');
      const asuntos = r.body.correos.map((c: { asunto: string }) => c.asunto);
      expect(asuntos).toEqual(expect.arrayContaining([`Reserva ${id} aprobada`, `Reserva ${id} cancelada`]));
    });

    it('guarda las preferencias de avisos y respeta la desactivacion', async () => {
      await request(app.getHttpServer()).put('/api/avisos/preferencias').set(como(tokenAlumno)).send({ correo: 'si' }).expect(400);
      const p = await request(app.getHttpServer())
        .put('/api/avisos/preferencias')
        .set(como(tokenAlumno))
        .send({ correo: false, recordatorio: true, resumen: true })
        .expect(200);
      expect(p.body).toEqual({ correo: false, recordatorio: true, resumen: true });
      const antes = (await request(app.getHttpServer()).get('/api/avisos/correos').set(como(tokenAlumno))).body.correos.length;
      await request(app.getHttpServer()).patch(`/api/reservas/${id}/reactivar`).set(como(tokenAdmin)).expect(200);
      const despues = (await request(app.getHttpServer()).get('/api/avisos/correos').set(como(tokenAlumno))).body.correos.length;
      expect(despues).toBe(antes);
      const resumen = await request(app.getHttpServer()).post('/api/avisos/resumen-semanal').set(como(tokenAdmin)).expect(200);
      expect(resumen.body.enviados).toBeGreaterThanOrEqual(1);
    });

    it('informa el uso semanal', async () => {
      const r = await request(app.getHttpServer()).get(`/api/reservas/uso-semanal?fecha=${fecha}`).set(como(tokenAlumno)).expect(200);
      expect(r.body).toMatchObject({ limite: 6 });
    });
  });

  describe('Incidencias con IA', () => {
    it('clasifica la incidencia en el servidor y la pone primera en la cola del admin', async () => {
      const r = await request(app.getHttpServer())
        .post('/api/incidencias')
        .set(como(tokenAlumno))
        .send({ recintoId: 4, descripcion: 'Hay un cable pelado en el camarin que bota chispas' })
        .expect(201);
      expect(r.body).toMatchObject({ estado: 'Pendiente', categoria: 'Seguridad', prioridad: 'Alta' });

      const cola = await request(app.getHttpServer()).get('/api/incidencias').set(como(tokenAdmin)).expect(200);
      expect(cola.body[0].prioridad).toBe('Alta');
      expect(cola.body[0].estado).toBe('Pendiente');
    });

    it('el admin cambia el estado y queda en el historial', async () => {
      const r = await request(app.getHttpServer()).patch('/api/incidencias/INC-005/estado').set(como(tokenAdmin)).send({ estado: 'Revision', comentario: 'Se envia cuadrilla' }).expect(200);
      expect(r.body.historial.at(-1)).toMatchObject({ estado: 'Revision', comentario: 'Se envia cuadrilla' });
    });

    it('POST /api/ia/clasificar responde con categoria y prioridad', async () => {
      const r = await request(app.getHttpServer()).post('/api/ia/clasificar').set(como(tokenAlumno)).send({ texto: 'El foco no enciende y esta oscuro' }).expect(200);
      expect(r.body.categoria).toBe('Iluminacion');
    });

    it('POST /api/ia/interpretar entiende una frase de reserva', async () => {
      const r = await request(app.getHttpServer()).post('/api/ia/interpretar').set(como(tokenAlumno)).send({ texto: 'reservar canchas multiuso manana a las 10' }).expect(200);
      expect(r.body).toMatchObject({ intencion: 'reservar', recintoId: 5, hora: 10 });
    });
  });

  describe('Talleres, eventos y metricas', () => {
    it('el estudiante se inscribe en un taller con cupo', async () => {
      const r = await request(app.getHttpServer()).post('/api/talleres/5/inscripcion').set(como(tokenAlumno)).send({ seccion: 'A' }).expect(201);
      expect(r.body.secciones[0].inscritos).toBe(13);
    });

    it('el admin crea un taller con secciones y ve la nomina', async () => {
      const nuevo = { nombre: 'Tenis Inicial', deporte: 'Tenis', jornada: 'Tarde', recintoId: 2, profesor: 'Ana Rios', secciones: [{ id: 'A', dias: 'Lunes', hora: '17:00 - 18:00', cupos: 8 }] };
      await request(app.getHttpServer()).post('/api/talleres').set(como(tokenAlumno)).send(nuevo).expect(403);
      const r = await request(app.getHttpServer()).post('/api/talleres').set(como(tokenAdmin)).send(nuevo).expect(201);
      expect(r.body.secciones).toEqual([expect.objectContaining({ id: 'A', cupos: 8, inscritos: 0 })]);
      const lista = await request(app.getHttpServer()).get('/api/talleres').set(como(tokenAdmin)).expect(200);
      expect(lista.body.find((t: { id: number }) => t.id === 5).alumnos).toContain('Pedro Porro');
    });

    it('no deja bajar cupos por debajo de los inscritos', () =>
      request(app.getHttpServer())
        .put('/api/talleres/2')
        .set(como(tokenAdmin))
        .send({ nombre: 'Yoga', deporte: 'Yoga', jornada: 'Tarde', recintoId: 3, profesor: 'Carolina Paz', secciones: [{ id: 'A', dias: 'Martes', hora: '17:00', cupos: 10 }] })
        .expect(400));

    it('la ocupacion no expone datos personales', async () => {
      const r = await request(app.getHttpServer()).get('/api/reservas/ocupacion').set(como(tokenAlumno)).expect(200);
      expect(r.body.bloques.length).toBeGreaterThan(0);
      expect(r.body.bloques[0].alumno).toBeUndefined();
      expect(r.body.ultimoCorrelativo).toBeGreaterThan(0);
    });

    it('no se puede inscribir en un taller lleno', () =>
      request(app.getHttpServer()).post('/api/talleres/2/inscripcion').set(como(tokenAlumno)).send({ seccion: 'A' }).expect(400));

    it('marca interes en un evento', async () => {
      const r = await request(app.getHttpServer()).post('/api/eventos/1/interes').set(como(tokenAlumno)).expect(200);
      expect(r.body).toMatchObject({ meInteresa: true, interesados: 1 });
    });

    it('las metricas son solo para el admin', async () => {
      await request(app.getHttpServer()).get('/api/metricas').set(como(tokenAlumno)).expect(403);
      const r = await request(app.getHttpServer()).get('/api/metricas').set(como(tokenAdmin)).expect(200);
      expect(r.body.recintos.total).toBe(6);
      expect(r.body.incidencias.criticas).toBeGreaterThanOrEqual(1);
    });
  });
});
