import {
  CeldaDisponibilidad,
  EventoDeportivo,
  Incidencia,
  Recinto,
  RecintoDisponible,
  SolicitudReserva,
  Taller,
} from './models';

export const RECINTOS: Recinto[] = [
  { id: 1, nombre: 'Cancha de Futbol', tipo: 'Cancha Exterior', capacidad: 20, estado: 'Disponible' },
  { id: 2, nombre: 'Gimnasio', tipo: 'Gimnasio Interior', capacidad: 120, estado: 'Disponible' },
  { id: 3, nombre: 'Cancha de Tenis', tipo: 'Cancha Exterior', capacidad: 8, estado: 'Disponible' },
  { id: 4, nombre: 'Cancha de Basquet', tipo: 'Cancha Interior', capacidad: 15, estado: 'Disponible' },
];

export const TALLERES: Taller[] = [
  { id: 1, nombre: 'Futbol Formativo', horario: 'Lun/Mie 18:00', cupos: 25, inscritos: 18 },
  { id: 2, nombre: 'Crossfit', horario: 'Mar/Jue 08:00', cupos: 20, inscritos: 20 },
  { id: 3, nombre: 'Gimnasia Artistica', horario: 'Vie 17:00', cupos: 15, inscritos: 9 },
  { id: 4, nombre: 'Handball', horario: 'Lun/Vie 19:00', cupos: 18, inscritos: 12 },
];

export const SOLICITUDES: SolicitudReserva[] = [
  { id: 'RES-101', alumno: 'Camila Rojas', recinto: 'Cancha de Futbol', fecha: '2026-09-15', hora: '18:00', estado: 'Pendiente' },
  { id: 'RES-102', alumno: 'Diego Fuentes', recinto: 'Gimnasio', fecha: '2026-09-16', hora: '09:00', estado: 'Pendiente' },
  { id: 'RES-103', alumno: 'Martin Tobar', recinto: 'Cancha de Tenis', fecha: '2026-09-14', hora: '17:00', estado: 'Aprobada' },
  { id: 'RES-104', alumno: 'Ivan Figueroa', recinto: 'Cancha de Basquet', fecha: '2026-09-13', hora: '20:00', estado: 'Rechazada' },
];

export const INCIDENCIAS: Incidencia[] = [
  { id: 'DAE-005', alumno: 'Martin Tobar', recinto: 'Cancha de Futbol', descripcion: 'Daño en malla de porteria', fecha: '2026-10-22 21:00', estado: 'Pendiente' },
  { id: 'DAE-006', alumno: 'Marcelo Salas', recinto: 'Cancha de Tenis', descripcion: 'Daño en malla', fecha: '2026-10-04 18:00', estado: 'Revision' },
  { id: 'DAE-007', alumno: 'Ivan Figueroa', recinto: 'Cancha Basquet', descripcion: 'Falta de balones', fecha: '2026-10-11 13:00', estado: 'Resuelto' },
];

export const MIS_REPORTES: Incidencia[] = [
  { id: 'DAE-007', alumno: 'Yo', recinto: 'Cancha Tenis', descripcion: 'Cerrada', fecha: '2026-07-15', estado: 'Resuelto' },
  { id: 'DAE-007', alumno: 'Yo', recinto: 'Cancha Futbol', descripcion: 'Resuelta', fecha: '2026-07-01', estado: 'Resuelto' },
];

export const RECINTOS_DISPONIBLES: RecintoDisponible[] = [
  { id: 1, nombre: 'Cancha Futbol 11v11', categoria: 'Futbol', disponible: true },
  { id: 2, nombre: 'Cancha de Tenis', categoria: 'Tenis', disponible: false },
  { id: 3, nombre: 'Gimnasio Azul', categoria: 'Gimnasio Azul', disponible: true },
  { id: 4, nombre: 'Cancha de Baloncesto', categoria: 'Baloncesto', disponible: true },
  { id: 5, nombre: 'Cancha Futbol Sala', categoria: 'Handball', disponible: true },
  { id: 6, nombre: 'Gimnasio Rojo', categoria: 'Gimnasio Rojo', disponible: true },
];

export const EVENTOS: EventoDeportivo[] = [
  { id: 1, titulo: 'Campeonato Intercarreras', descripcion: '27 de Julio comienza el campeonato de Futbol' },
  { id: 2, titulo: 'Clases de Handball', descripcion: 'La UTA abre sus puertas para toda la comunidad que quiera conocer este deporte' },
  { id: 3, titulo: 'Clases de Crossfit', descripcion: 'Clases gratis de Crossfit para alumnos' },
  { id: 4, titulo: 'Baloncesto', descripcion: 'Entrenamientos de baloncesto todos los martes y jueves' },
  { id: 5, titulo: 'Gimnasia Artistica', descripcion: '15 de Noviembre campeonato regional' },
];

const DIAS = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];
const HORAS = Array.from({ length: 15 }, (_, i) => `${(8 + i).toString().padStart(2, '0')}:00`);

export const DIAS_SEMANA = DIAS;
export const HORAS_DIA = HORAS;

function celda(estado: CeldaDisponibilidad['estado'], detalle?: string): CeldaDisponibilidad {
  return { estado, detalle };
}

export function generarDisponibilidad(): CeldaDisponibilidad[][] {
  const grid: CeldaDisponibilidad[][] = HORAS.map(() => DIAS.map(() => celda('libre')));
  grid[2][1] = celda('reservado');
  grid[7][2] = celda('reservado');
  grid[10][1] = celda('mireserva', 'M. Soler');
  grid[0][6] = celda('mantenimiento');
  grid[1][6] = celda('mantenimiento');
  return grid;
}
