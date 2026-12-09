import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { ahoraIso, iso, lunesDe, sumarDias, hoy, yaPaso } from '../comun/fechas.js';
import type { EstadoIncidencia, EstadoReserva } from '../comun/tipos.js';
import { Bloqueo, Evento, Incidencia, Recinto, Reserva, Seccion, Taller, Usuario, type Movimiento } from '../entidades.js';
import { ClasificadorIncidencias } from '../ia/clasificador-incidencias.js';

/** Contraseña de las cuentas de demostracion (documentada en el README). */
export const CLAVE_DEMO = 'clave1234';

const NOMBRES = ['Carlos', 'Willian', 'Marcelo', 'Martin', 'Ivan', 'Camila', 'Diego', 'Valentina', 'Josefa', 'Benjamin', 'Fernanda', 'Matias', 'Catalina', 'Tomas', 'Antonia', 'Vicente', 'Isidora', 'Joaquin'];
const APELLIDOS = ['Tevez', 'Pacho', 'Salas', 'Tobar', 'Figueroa', 'Rojas', 'Fuentes', 'Soto', 'Mamani', 'Castillo', 'Choque', 'Vargas', 'Flores', 'Gutierrez', 'Quispe', 'Araya', 'Munoz', 'Contreras'];

function dv(cuerpo: number): string {
  let suma = 0;
  let mult = 2;
  for (let n = cuerpo; n > 0; n = Math.floor(n / 10)) {
    suma += (n % 10) * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }
  const r = 11 - (suma % 11);
  return r === 11 ? '0' : r === 10 ? 'K' : `${r}`;
}

export function formatoRut(cuerpo: number): string {
  return `${cuerpo.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv(cuerpo)}`;
}

function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

/**
 * Carga datos de demostracion la primera vez que arranca la API (BD vacia).
 * Son los mismos datos que usa el frontend en modo maqueta, con fechas relativas a hoy.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly log = new Logger(SeedService.name);

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    if (this.config.get('SEED', 'true') === 'false') return;
    if ((await this.db.getRepository(Usuario).count()) > 0) return;
    await this.sembrar();
  }

  /** Borra todo y vuelve a cargar los datos de demostracion (lo usan las pruebas e2e). */
  async reiniciar() {
    await this.db.synchronize(true);
    await this.sembrar();
  }

  async sembrar() {
    const clave = await bcrypt.hash(CLAVE_DEMO, 10);
    await this.db.transaction(async (m) => {
      // ---- Usuarios
      const usuarios = m.getRepository(Usuario);
      const admin = await usuarios.save(
        usuarios.create({ nombre: 'Admin DAE', rut: formatoRut(12345678), correo: 'admin@uta.cl', carrera: null, rol: 'admin', claveHash: clave }),
      );
      const pedro = await usuarios.save(
        usuarios.create({
          nombre: 'Pedro Porro',
          rut: formatoRut(20456789),
          correo: 'pedro.porro@alumnos.uta.cl',
          carrera: 'Ingenieria Civil en Computacion e Informatica',
          rol: 'estudiante',
          claveHash: clave,
        }),
      );
      const alumnos = await usuarios.save(
        NOMBRES.map((n, i) =>
          usuarios.create({
            nombre: `${n} ${APELLIDOS[i]}`,
            rut: formatoRut(19000000 + i * 137911 + 4321),
            correo: `${n}.${APELLIDOS[i]}@alumnos.uta.cl`.toLowerCase(),
            carrera: null,
            rol: 'estudiante',
            claveHash: clave,
          }),
        ),
      );

      // ---- Recintos
      await m.getRepository(Recinto).save([
        { id: 1, nombre: 'Cancha Futbol 11v11', tipo: 'Cancha Exterior', deportes: ['Futbol'], capacidad: 22, estado: 'Disponible', img: 'img/recintos/cancha-futbol.jpg', ubicacion: 'Campus Saucache, sector norte' },
        { id: 2, nombre: 'Cancha de Tenis', tipo: 'Cancha Exterior', deportes: ['Tenis'], capacidad: 4, estado: 'Mantenimiento', img: 'img/recintos/cancha-tenis.jpg', ubicacion: 'Campus Saucache, junto al casino' },
        { id: 3, nombre: 'Gimnasio Azul', tipo: 'Gimnasio Interior', deportes: ['Voleibol', 'Baloncesto', 'Yoga'], capacidad: 40, estado: 'Disponible', img: 'img/recintos/gimnasio-azul.jpg', ubicacion: 'Campus Saucache, edificio DAE' },
        { id: 4, nombre: 'Gimnasio Techado', tipo: 'Gimnasio Interior', deportes: ['Baloncesto', 'Handball', 'Voleibol'], capacidad: 120, estado: 'Disponible', img: 'img/recintos/gimnasio-techado.jpg', ubicacion: 'Campus Saucache, domo central' },
        { id: 5, nombre: 'Canchas Multiuso', tipo: 'Cancha Exterior', deportes: ['Futbol', 'Handball', 'Baloncesto'], capacidad: 14, estado: 'Disponible', img: 'img/recintos/canchas-multiuso.jpg', ubicacion: 'Campus Saucache, sector sur' },
        { id: 6, nombre: 'Gimnasio Rojo', tipo: 'Gimnasio Interior', deportes: ['Handball', 'Voleibol', 'Crossfit'], capacidad: 40, estado: 'Disponible', img: 'img/recintos/gimnasio-rojo.jpg', ubicacion: 'Campus Saucache, edificio deportes' },
      ]);

      // ---- Bloqueos por mantencion (semana actual y siguiente)
      const lunes = lunesDe(hoy());
      const bloqueos: Partial<Bloqueo>[] = [];
      for (const s of [0, 1]) {
        for (const h of [8, 9, 10]) bloqueos.push({ recintoId: 3, fecha: iso(sumarDias(lunes, s * 7 + 6)), hora: h, motivo: 'Limpieza profunda' });
        for (const h of [8, 9]) bloqueos.push({ recintoId: 1, fecha: iso(sumarDias(lunes, s * 7 + 6)), hora: h, motivo: 'Riego de cesped' });
        for (const h of [14, 15]) bloqueos.push({ recintoId: 4, fecha: iso(sumarDias(lunes, s * 7 + 2)), hora: h, motivo: 'Uso institucional' });
      }
      await m.getRepository(Bloqueo).save(bloqueos);

      // ---- Reservas: historial de Pedro + reservas de otros alumnos en 3 semanas
      const base = hoy();
      const reservas: Reserva[] = [];
      const repoR = m.getRepository(Reserva);
      const propias: Array<[number, number, number, EstadoReserva, string?]> = [
        [1, -16, 17, 'Finalizada'],
        [2, -9, 19, 'Finalizada'],
        [4, -6, 11, 'Cancelada', 'Tenia evaluacion ese dia'],
        [1, 1, 18, 'Confirmada'],
        [5, 3, 10, 'Pendiente'],
      ];
      propias.forEach(([recintoId, dias, hora, estado, motivo], i) =>
        reservas.push(
          repoR.create({
            id: `DAE-${String(i + 3).padStart(3, '0')}`,
            usuarioId: pedro.id,
            alumno: pedro.nombre,
            rut: pedro.rut,
            recintoId,
            fecha: iso(sumarDias(base, dias)),
            hora,
            estado,
            motivo: motivo ?? null,
            creadaEn: ahoraIso(),
          }),
        ),
      );
      const r = azar(2026);
      let n = 20;
      for (let semana = -1; semana <= 1; semana++) {
        for (const recintoId of [1, 3, 4, 5, 6]) {
          const cantidad = 4 + Math.floor(r() * 4);
          for (let k = 0; k < cantidad; k++) {
            const fecha = iso(sumarDias(lunes, semana * 7 + Math.floor(r() * 7)));
            const hora = 8 + Math.floor(r() * 15);
            const alumno = alumnos[Math.floor(r() * alumnos.length)];
            const p = r();
            if (reservas.some((x) => x.recintoId === recintoId && x.fecha === fecha && x.hora === hora)) continue;
            if (bloqueos.some((b) => b.recintoId === recintoId && b.fecha === fecha && b.hora === hora)) continue;
            const estado: EstadoReserva = p < 0.12 ? 'Cancelada' : p < 0.4 ? 'Pendiente' : 'Confirmada';
            reservas.push(
              repoR.create({
                id: `DAE-${String(n++).padStart(3, '0')}`,
                usuarioId: alumno.id,
                alumno: alumno.nombre,
                rut: alumno.rut,
                recintoId,
                fecha,
                hora,
                estado,
                motivo: estado === 'Cancelada' ? 'Cancelada por el alumno' : null,
                creadaEn: ahoraIso(),
              }),
            );
          }
        }
      }
      for (const x of reservas) {
        if ((x.estado === 'Confirmada' || x.estado === 'Pendiente') && yaPaso(x.fecha, x.hora + 1)) {
          if (x.estado === 'Pendiente') x.motivo = 'No fue aprobada a tiempo';
          x.estado = x.estado === 'Confirmada' ? 'Finalizada' : 'Cancelada';
        }
      }
      await repoR.save(reservas);

      // ---- Talleres y secciones (inscritos historicos sin cuenta = inscritosExternos)
      const talleres: Array<[Omit<Taller, 'id'> & { id: number }, Array<[string, string, string, number, number]>]> = [
        [{ id: 1, nombre: 'Futbol Sala', deporte: 'Futbol', jornada: 'Manana', recintoId: 5, profesor: 'Rodrigo Mena' }, [['A', 'Lunes y Miercoles', '09:00 - 13:00', 20, 19]]],
        [{ id: 2, nombre: 'Yoga', deporte: 'Yoga', jornada: 'Tarde', recintoId: 3, profesor: 'Carolina Paz' }, [['A', 'Martes y Jueves', '17:00 - 18:00', 40, 40]]],
        [{ id: 3, nombre: 'Voleibol Mixto', deporte: 'Voleibol', jornada: 'Noche', recintoId: 6, profesor: 'Andres Lillo' }, [['A', 'Viernes', '19:30 - 21:00', 25, 25]]],
        [
          { id: 4, nombre: 'Crossfit', deporte: 'Crossfit', jornada: 'Manana y Tarde', recintoId: 6, profesor: 'Javiera Tapia' },
          [
            ['A', 'Lunes y Jueves', '07:30 - 08:30', 20, 14],
            ['B', 'Martes y Viernes', '18:00 - 19:00', 20, 9],
          ],
        ],
        [{ id: 5, nombre: 'Handball', deporte: 'Handball', jornada: 'Tarde', recintoId: 4, profesor: 'Felipe Rivera' }, [['A', 'Miercoles', '16:00 - 18:00', 24, 12]]],
        [{ id: 6, nombre: 'Baloncesto', deporte: 'Baloncesto', jornada: 'Tarde', recintoId: 4, profesor: 'Daniela Rojas' }, [['A', 'Martes y Jueves', '18:00 - 19:30', 30, 22]]],
      ];
      await m.getRepository(Taller).save(talleres.map(([t]) => t));
      await m.getRepository(Seccion).save(
        talleres.flatMap(([t, secs]) => secs.map(([codigo, dias, hora, cupos, inscritosExternos]) => ({ tallerId: t.id, codigo, dias, hora, cupos, inscritosExternos }))),
      );

      // ---- Incidencias (clasificadas con el mismo modelo de IA)
      const ia = new ClasificadorIncidencias();
      const haceDias = (d: number, h: string) => `${iso(sumarDias(base, -d))}T${h}`;
      const quien = (nombre: string) => [pedro, ...alumnos].find((u) => u.nombre === nombre)?.id ?? null;
      const mk = (id: string, alumno: string, recintoId: number, descripcion: string, dias: number, h: string, estado: EstadoIncidencia, evidencia?: string) => {
        const fecha = haceDias(dias, h);
        const historial: Movimiento[] = [{ fecha, estado: 'Pendiente', comentario: 'Reporte recibido' }];
        if (estado !== 'Pendiente') historial.push({ fecha: haceDias(Math.max(dias - 1, 0), '10:15'), estado: 'Revision', comentario: 'Se asigna a mantencion DAE' });
        if (estado === 'Resuelto') historial.push({ fecha: haceDias(Math.max(dias - 3, 0), '16:40'), estado: 'Resuelto', comentario: 'Problema solucionado' });
        const c = ia.clasificar(descripcion);
        return {
          id, usuarioId: quien(alumno), alumno, recintoId, descripcion, fecha, estado, evidencia: evidencia ?? null, historial,
          categoria: c.categoria, prioridad: c.prioridad, confianza: Number(c.confianza.toFixed(3)),
        } satisfies Incidencia;
      };
      await m.getRepository(Incidencia).save([
        mk('INC-001', pedro.nombre, 2, 'La red de tenis esta rota en el centro y cuelga hasta el suelo', 70, '18:20', 'Resuelto', 'red-tenis.jpg'),
        mk('INC-002', pedro.nombre, 1, 'Un foco de iluminacion del lado norte no enciende', 40, '20:05', 'Resuelto'),
        mk('INC-005', 'Martin Tobar', 1, 'Dano en malla de porteria', 1, '21:00', 'Pendiente', 'malla-porteria.jpg'),
        mk('INC-006', 'Marcelo Salas', 2, 'Dano en malla lateral de la cancha', 5, '18:00', 'Revision'),
        mk('INC-007', 'Ivan Figueroa', 4, 'Faltan balones de baloncesto en bodega', 12, '13:00', 'Resuelto'),
        mk('INC-008', 'Camila Rojas', 6, 'Filtracion de agua en camarines de mujeres', 0, '09:30', 'Pendiente', 'camarin.jpg'),
        mk('INC-009', 'Diego Fuentes', 5, 'Arco de handball suelto, se mueve al tocarlo', 0, '11:10', 'Pendiente'),
        mk('INC-010', 'Valentina Soto', 3, 'Piso resbaloso cerca de la entrada principal', 3, '08:45', 'Revision'),
      ]);

      // ---- Eventos
      const d = (k: number) => iso(sumarDias(base, k));
      await m.getRepository(Evento).save([
        { id: 1, titulo: 'Campeonato Intercarreras', fecha: d(4), deporte: 'Futbol', lugar: 'Cancha Futbol 11v11', descripcion: 'Comienza el campeonato de futbol entre carreras. Inscribe a tu equipo en la oficina DAE.', img: 'img/recintos/cancha-futbol.jpg' },
        { id: 2, titulo: 'Clases de Handball', fecha: d(7), deporte: 'Handball', lugar: 'Canchas Multiuso', descripcion: 'La UTA abre sus puertas para toda la comunidad que quiera conocer este deporte.', img: 'img/recintos/canchas-multiuso.jpg' },
        { id: 3, titulo: 'Clases de Crossfit', fecha: d(9), deporte: 'Crossfit', lugar: 'Gimnasio Azul', descripcion: 'Clases gratis de crossfit para alumnos, no necesitas experiencia previa.', img: 'img/recintos/gimnasio-azul.jpg' },
        { id: 4, titulo: 'Baloncesto', fecha: d(12), deporte: 'Baloncesto', lugar: 'Gimnasio Techado', descripcion: 'Entrenamientos abiertos de baloncesto todos los martes y jueves.', img: 'img/recintos/gimnasio-techado.jpg' },
        { id: 5, titulo: 'Gimnasia Artistica', fecha: d(53), deporte: 'Gimnasia', lugar: 'Gimnasio Rojo', descripcion: 'Campeonato regional de gimnasia artistica con delegaciones de todo el norte.', img: 'img/recintos/gimnasio-rojo.jpg' },
      ]);

      this.log.log(`Datos de demostracion cargados: ${alumnos.length + 2} usuarios, ${reservas.length} reservas (admin: ${admin.correo})`);
    });
  }
}
