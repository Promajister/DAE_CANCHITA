export type Rol = 'admin' | 'estudiante';

export type EstadoRecinto = 'Disponible' | 'Mantenimiento' | 'Bloqueado';
export type TipoRecinto = 'Cancha Exterior' | 'Cancha Interior' | 'Gimnasio Interior';
export type Deporte = 'Futbol' | 'Handball' | 'Tenis' | 'Baloncesto' | 'Voleibol' | 'Yoga' | 'Crossfit' | 'Gimnasia';

export interface Recinto {
  id: number;
  nombre: string;
  tipo: TipoRecinto;
  deportes: Deporte[];
  capacidad: number;
  estado: EstadoRecinto;
  img: string;
  ubicacion: string;
}

export interface Seccion {
  id: string;
  dias: string;
  hora: string;
  cupos: number;
  inscritos: number;
}

export interface Taller {
  id: number;
  nombre: string;
  deporte: Deporte;
  jornada: string;
  recintoId: number;
  profesor: string;
  secciones: Seccion[];
  alumnos: string[];
}

export type EstadoReserva = 'Pendiente' | 'Confirmada' | 'Cancelada' | 'Finalizada';

export interface Reserva {
  id: string;
  alumno: string;
  rut: string;
  recintoId: number;
  fecha: string;
  hora: number;
  estado: EstadoReserva;
  motivo?: string;
}

export type EstadoIncidencia = 'Pendiente' | 'Revision' | 'Resuelto';

export interface Movimiento {
  fecha: string;
  estado: EstadoIncidencia;
  comentario: string;
}

export type CategoriaIncidencia = 'Infraestructura' | 'Equipamiento' | 'Iluminacion' | 'Limpieza' | 'Seguridad';
export type PrioridadIncidencia = 'Alta' | 'Media' | 'Baja';

export interface Incidencia {
  id: string;
  alumno: string;
  recintoId: number;
  descripcion: string;
  fecha: string;
  estado: EstadoIncidencia;
  evidencia?: string;
  historial: Movimiento[];
  /** Clasificacion sugerida por la IA al momento del reporte. */
  categoria?: CategoriaIncidencia;
  prioridad?: PrioridadIncidencia;
  confianza?: number;
}

export interface Bloqueo {
  recintoId: number;
  fecha: string;
  hora: number;
}

export interface Evento {
  id: number;
  titulo: string;
  fecha: string;
  deporte: Deporte;
  lugar: string;
  descripcion: string;
  img: string;
}

export interface Usuario {
  nombre: string;
  rut: string;
  correo: string;
  carrera?: string;
  rol: Rol;
}

export type EstadoCelda = 'libre' | 'reservado' | 'mantenimiento' | 'mireserva' | 'pasado';

export interface Celda {
  fecha: string;
  hora: number;
  estado: EstadoCelda;
  reserva?: Reserva;
}
