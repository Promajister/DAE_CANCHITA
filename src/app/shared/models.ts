export interface Recinto {
  id: number;
  nombre: string;
  tipo: string;
  capacidad: number;
  estado: 'Disponible' | 'Bloqueado' | 'Mantenimiento';
}

export interface Taller {
  id: number;
  nombre: string;
  horario: string;
  cupos: number;
  inscritos: number;
}

export interface SolicitudReserva {
  id: string;
  alumno: string;
  recinto: string;
  fecha: string;
  hora: string;
  estado: 'Pendiente' | 'Aprobada' | 'Rechazada';
}

export interface Incidencia {
  id: string;
  alumno: string;
  recinto: string;
  descripcion: string;
  fecha: string;
  estado: 'Pendiente' | 'Revision' | 'Resuelto';
}

export interface RecintoDisponible {
  id: number;
  nombre: string;
  categoria: string;
  disponible: boolean;
}

export interface EventoDeportivo {
  id: number;
  titulo: string;
  descripcion: string;
}

export interface CeldaDisponibilidad {
  estado: 'libre' | 'reservado' | 'mantenimiento' | 'mireserva';
  detalle?: string;
}
