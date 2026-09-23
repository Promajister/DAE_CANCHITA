import { Bloqueo, Evento, Incidencia, Recinto, Reserva, Taller, Usuario } from './models';
import { hoy, iso, lunesDe, sumarDias, yaPaso } from '../core/fechas';

export const ESTUDIANTE: Usuario = {
  nombre: 'Pedro Porro',
  rut: formatoRut(20456789),
  correo: 'pedro.porro@campus.cl',
  carrera: 'Ingenieria Civil en Computacion e Informatica',
  rol: 'estudiante',
};

export const ADMIN: Usuario = {
  nombre: 'Admin DAE',
  rut: formatoRut(12345678),
  correo: 'admin.dae@campus.cl',
  rol: 'admin',
};

export const LIMITE_HORAS_SEMANA = 6;

export const RECINTOS: Recinto[] = [
  { id: 1, nombre: 'Cancha Futbol 11v11', tipo: 'Cancha Exterior', deportes: ['Futbol'], capacidad: 22, estado: 'Disponible', img: 'img/recintos/cancha-futbol.jpg', ubicacion: 'Campus Saucache, sector norte' },
  { id: 2, nombre: 'Cancha de Tenis', tipo: 'Cancha Exterior', deportes: ['Tenis'], capacidad: 4, estado: 'Mantenimiento', img: 'img/recintos/cancha-tenis.jpg', ubicacion: 'Campus Saucache, junto al casino' },
  { id: 3, nombre: 'Gimnasio Azul', tipo: 'Gimnasio Interior', deportes: ['Voleibol', 'Baloncesto', 'Yoga'], capacidad: 40, estado: 'Disponible', img: 'img/recintos/gimnasio-azul.jpg', ubicacion: 'Campus Saucache, edificio DAE' },
  { id: 4, nombre: 'Gimnasio Techado', tipo: 'Gimnasio Interior', deportes: ['Baloncesto', 'Handball', 'Voleibol'], capacidad: 120, estado: 'Disponible', img: 'img/recintos/gimnasio-techado.jpg', ubicacion: 'Campus Saucache, domo central' },
  { id: 5, nombre: 'Canchas Multiuso', tipo: 'Cancha Exterior', deportes: ['Futbol', 'Handball', 'Baloncesto'], capacidad: 14, estado: 'Disponible', img: 'img/recintos/canchas-multiuso.jpg', ubicacion: 'Campus Saucache, sector sur' },
  { id: 6, nombre: 'Gimnasio Rojo', tipo: 'Gimnasio Interior', deportes: ['Handball', 'Voleibol', 'Crossfit'], capacidad: 40, estado: 'Disponible', img: 'img/recintos/gimnasio-rojo.jpg', ubicacion: 'Campus Saucache, edificio deportes' },
];

const NOMBRES = ['Carlos', 'Willian', 'Marcelo', 'Martin', 'Ivan', 'Camila', 'Diego', 'Valentina', 'Josefa', 'Benjamin', 'Fernanda', 'Matias', 'Catalina', 'Tomas', 'Antonia', 'Vicente', 'Isidora', 'Joaquin'];
const APELLIDOS = ['Tevez', 'Pacho', 'Salas', 'Tobar', 'Figueroa', 'Rojas', 'Fuentes', 'Soto', 'Mamani', 'Castillo', 'Choque', 'Vargas', 'Flores', 'Gutierrez', 'Quispe', 'Araya', 'Munoz', 'Contreras'];

function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function dv(cuerpo: number): string {
  let suma = 0;
  let mult = 2;
  let n = cuerpo;
  while (n > 0) {
    suma += (n % 10) * mult;
    n = Math.floor(n / 10);
    mult = mult === 7 ? 2 : mult + 1;
  }
  const r = 11 - (suma % 11);
  return r === 11 ? '0' : r === 10 ? 'K' : `${r}`;
}

function formatoRut(cuerpo: number): string {
  return `${cuerpo.toLocaleString('es-CL').replace(/,/g, '.')}-${dv(cuerpo)}`;
}

export const ALUMNOS = NOMBRES.map((n, i) => ({
  nombre: `${n} ${APELLIDOS[i]}`,
  rut: formatoRut(19000000 + i * 137911 + 4321),
}));

function nombresPara(cantidad: number, semilla: number): string[] {
  const r = azar(semilla);
  const lista: string[] = [];
  let i = 0;
  while (lista.length < cantidad && i < 500) {
    const n = `${NOMBRES[Math.floor(r() * NOMBRES.length)]} ${APELLIDOS[Math.floor(r() * APELLIDOS.length)]}`;
    if (!lista.includes(n)) lista.push(n);
    i++;
  }
  return lista;
}

export const TALLERES: Taller[] = [
  { id: 1, nombre: 'Futbol Sala', deporte: 'Futbol', jornada: 'Manana', recintoId: 5, profesor: 'Rodrigo Mena', secciones: [{ id: 'A', dias: 'Lunes y Miercoles', hora: '09:00 - 13:00', cupos: 20, inscritos: 19 }], alumnos: [] },
  { id: 2, nombre: 'Yoga', deporte: 'Yoga', jornada: 'Tarde', recintoId: 3, profesor: 'Carolina Paz', secciones: [{ id: 'A', dias: 'Martes y Jueves', hora: '17:00 - 18:00', cupos: 40, inscritos: 40 }], alumnos: [] },
  { id: 3, nombre: 'Voleibol Mixto', deporte: 'Voleibol', jornada: 'Noche', recintoId: 6, profesor: 'Andres Lillo', secciones: [{ id: 'A', dias: 'Viernes', hora: '19:30 - 21:00', cupos: 25, inscritos: 25 }], alumnos: [] },
  { id: 4, nombre: 'Crossfit', deporte: 'Crossfit', jornada: 'Manana y Tarde', recintoId: 6, profesor: 'Javiera Tapia', secciones: [{ id: 'A', dias: 'Lunes y Jueves', hora: '07:30 - 08:30', cupos: 20, inscritos: 14 }, { id: 'B', dias: 'Martes y Viernes', hora: '18:00 - 19:00', cupos: 20, inscritos: 9 }], alumnos: [] },
  { id: 5, nombre: 'Handball', deporte: 'Handball', jornada: 'Tarde', recintoId: 4, profesor: 'Felipe Rivera', secciones: [{ id: 'A', dias: 'Miercoles', hora: '16:00 - 18:00', cupos: 24, inscritos: 12 }], alumnos: [] },
  { id: 6, nombre: 'Baloncesto', deporte: 'Baloncesto', jornada: 'Tarde', recintoId: 4, profesor: 'Daniela Rojas', secciones: [{ id: 'A', dias: 'Martes y Jueves', hora: '18:00 - 19:30', cupos: 30, inscritos: 22 }], alumnos: [] },
];

TALLERES.forEach((t) => {
  const total = t.secciones.reduce((s, x) => s + x.inscritos, 0);
  t.alumnos = nombresPara(total, t.id * 97);
});

export function generarReservas(): Reserva[] {
  const base = hoy();
  const lunes = lunesDe(base);
  const r = azar(2026);
  const lista: Reserva[] = [];
  let n = 20;

  const propias: Array<[number, number, number, Reserva['estado'], string?]> = [
    [1, -16, 17, 'Finalizada'],
    [2, -9, 19, 'Finalizada'],
    [4, -6, 11, 'Cancelada', 'Tenia evaluacion ese dia'],
    [1, 1, 18, 'Confirmada'],
    [5, 3, 10, 'Pendiente'],
  ];
  propias.forEach(([rec, dias, h, estado, motivo], i) => {
    lista.push({
      id: `DAE-${`${i + 3}`.padStart(3, '0')}`,
      alumno: ESTUDIANTE.nombre,
      rut: ESTUDIANTE.rut,
      recintoId: rec,
      fecha: iso(sumarDias(base, dias)),
      hora: h,
      estado,
      motivo,
    });
  });

  for (let semana = -1; semana <= 1; semana++) {
    for (const rec of [1, 3, 4, 5, 6]) {
      const cantidad = 4 + Math.floor(r() * 4);
      for (let k = 0; k < cantidad; k++) {
        const fecha = iso(sumarDias(lunes, semana * 7 + Math.floor(r() * 7)));
        const h = 8 + Math.floor(r() * 15);
        if (lista.some((x) => x.recintoId === rec && x.fecha === fecha && x.hora === h)) continue;
        const alumno = ALUMNOS[Math.floor(r() * ALUMNOS.length)];
        const p = r();
        const estado: Reserva['estado'] = p < 0.12 ? 'Cancelada' : p < 0.4 ? 'Pendiente' : 'Confirmada';
        lista.push({
          id: `DAE-${`${n++}`.padStart(3, '0')}`,
          alumno: alumno.nombre,
          rut: alumno.rut,
          recintoId: rec,
          fecha,
          hora: h,
          estado,
          motivo: estado === 'Cancelada' ? 'Cancelada por el alumno' : undefined,
        });
      }
    }
  }

  return lista.map((x) =>
    (x.estado === 'Confirmada' || x.estado === 'Pendiente') && yaPaso(x.fecha, x.hora + 1)
      ? { ...x, estado: x.estado === 'Confirmada' ? 'Finalizada' : 'Cancelada', motivo: x.estado === 'Pendiente' ? 'No fue aprobada a tiempo' : x.motivo }
      : x,
  );
}

export function generarBloqueos(): Bloqueo[] {
  const lunes = lunesDe(hoy());
  const lista: Bloqueo[] = [];
  for (const semana of [0, 1]) {
    for (const h of [8, 9, 10]) lista.push({ recintoId: 3, fecha: iso(sumarDias(lunes, semana * 7 + 6)), hora: h });
    for (const h of [8, 9]) lista.push({ recintoId: 1, fecha: iso(sumarDias(lunes, semana * 7 + 6)), hora: h });
    for (const h of [14, 15]) lista.push({ recintoId: 4, fecha: iso(sumarDias(lunes, semana * 7 + 2)), hora: h });
  }
  return lista;
}

function haceDias(n: number, h: string): string {
  return `${iso(sumarDias(hoy(), -n))}T${h}`;
}

export function generarIncidencias(): Incidencia[] {
  const mk = (id: string, alumno: string, recintoId: number, descripcion: string, dias: number, h: string, estado: Incidencia['estado'], evidencia?: string): Incidencia => {
    const fecha = haceDias(dias, h);
    const historial: Incidencia['historial'] = [{ fecha, estado: 'Pendiente', comentario: 'Reporte recibido' }];
    if (estado !== 'Pendiente') historial.push({ fecha: haceDias(Math.max(dias - 1, 0), '10:15'), estado: 'Revision', comentario: 'Se asigna a mantencion DAE' });
    if (estado === 'Resuelto') historial.push({ fecha: haceDias(Math.max(dias - 3, 0), '16:40'), estado: 'Resuelto', comentario: 'Problema solucionado' });
    return { id, alumno, recintoId, descripcion, fecha, estado, evidencia, historial };
  };
  return [
    mk('INC-001', ESTUDIANTE.nombre, 2, 'La red de tenis esta rota en el centro y cuelga hasta el suelo', 70, '18:20', 'Resuelto', 'red-tenis.jpg'),
    mk('INC-002', ESTUDIANTE.nombre, 1, 'Un foco de iluminacion del lado norte no enciende', 40, '20:05', 'Resuelto'),
    mk('INC-005', 'Martin Tobar', 1, 'Dano en malla de porteria', 1, '21:00', 'Pendiente', 'malla-porteria.jpg'),
    mk('INC-006', 'Marcelo Salas', 2, 'Dano en malla lateral de la cancha', 5, '18:00', 'Revision'),
    mk('INC-007', 'Ivan Figueroa', 4, 'Faltan balones de baloncesto en bodega', 12, '13:00', 'Resuelto'),
    mk('INC-008', 'Camila Rojas', 6, 'Filtracion de agua en camarines de mujeres', 0, '09:30', 'Pendiente', 'camarin.jpg'),
    mk('INC-009', 'Diego Fuentes', 5, 'Arco de handball suelto, se mueve al tocarlo', 0, '11:10', 'Pendiente'),
    mk('INC-010', 'Valentina Soto', 3, 'Piso resbaloso cerca de la entrada principal', 3, '08:45', 'Revision'),
  ];
}

export function generarEventos(): Evento[] {
  const d = (n: number) => iso(sumarDias(hoy(), n));
  return [
    { id: 1, titulo: 'Campeonato Intercarreras', fecha: d(4), deporte: 'Futbol', lugar: 'Cancha Futbol 11v11', descripcion: 'Comienza el campeonato de futbol entre carreras. Inscribe a tu equipo en la oficina DAE.', img: 'img/recintos/cancha-futbol.jpg' },
    { id: 2, titulo: 'Clases de Handball', fecha: d(7), deporte: 'Handball', lugar: 'Canchas Multiuso', descripcion: 'La UTA abre sus puertas para toda la comunidad que quiera conocer este deporte.', img: 'img/recintos/canchas-multiuso.jpg' },
    { id: 3, titulo: 'Clases de Crossfit', fecha: d(9), deporte: 'Crossfit', lugar: 'Gimnasio Azul', descripcion: 'Clases gratis de crossfit para alumnos, no necesitas experiencia previa.', img: 'img/recintos/gimnasio-azul.jpg' },
    { id: 4, titulo: 'Baloncesto', fecha: d(12), deporte: 'Baloncesto', lugar: 'Gimnasio Techado', descripcion: 'Entrenamientos abiertos de baloncesto todos los martes y jueves.', img: 'img/recintos/gimnasio-techado.jpg' },
    { id: 5, titulo: 'Gimnasia Artistica', fecha: d(53), deporte: 'Gimnasia', lugar: 'Gimnasio Rojo', descripcion: 'Campeonato regional de gimnasia artistica con delegaciones de todo el norte.', img: 'img/recintos/gimnasio-rojo.jpg' },
  ];
}

export const USO_MENSUAL = [12, 10, 16, 18, 14, 20, 22, 17, 19, 21, 15, 11];

export const METRICAS = {
  usoPromedio: 65,
  enUso: 18,
  totalCanchas: 24,
  deportes: ['Futbol', 'Handball', 'Baloncesto', 'Voleibol', 'Otros'],
  colores: ['#1558B1', '#D64545', '#F2B632', '#2E9E5B', '#9AA0A6'],
  porDia: [
    [30, 12, 15, 10, 8],
    [28, 18, 12, 14, 6],
    [35, 10, 20, 12, 9],
    [22, 14, 10, 8, 5],
    [40, 16, 18, 15, 11],
    [45, 20, 14, 10, 12],
    [18, 6, 8, 5, 4],
  ],
  porRecinto: [
    { recintoId: 1, reservas: 78, uso: 88, tendencia: 6 },
    { recintoId: 4, reservas: 112, uso: 67, tendencia: 3 },
    { recintoId: 5, reservas: 64, uso: 58, tendencia: -4 },
    { recintoId: 3, reservas: 41, uso: 49, tendencia: 2 },
    { recintoId: 6, reservas: 37, uso: 45, tendencia: -2 },
    { recintoId: 2, reservas: 22, uso: 45, tendencia: -9 },
  ],
};
