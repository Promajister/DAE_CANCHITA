/** Tipos de dominio compartidos (equivalentes a src/app/shared/models.ts del frontend). */

export const ROLES = ['admin', 'estudiante'] as const;
export type Rol = (typeof ROLES)[number];

export const ESTADOS_RECINTO = ['Disponible', 'Mantenimiento', 'Bloqueado'] as const;
export type EstadoRecinto = (typeof ESTADOS_RECINTO)[number];

export const TIPOS_RECINTO = ['Cancha Exterior', 'Cancha Interior', 'Gimnasio Interior'] as const;
export type TipoRecinto = (typeof TIPOS_RECINTO)[number];

export const DEPORTES = ['Futbol', 'Handball', 'Tenis', 'Baloncesto', 'Voleibol', 'Yoga', 'Crossfit', 'Gimnasia'] as const;
export type Deporte = (typeof DEPORTES)[number];

export const ESTADOS_RESERVA = ['Pendiente', 'Confirmada', 'Cancelada', 'Finalizada'] as const;
export type EstadoReserva = (typeof ESTADOS_RESERVA)[number];

export const ESTADOS_INCIDENCIA = ['Pendiente', 'Revision', 'Resuelto'] as const;
export type EstadoIncidencia = (typeof ESTADOS_INCIDENCIA)[number];

export const CATEGORIAS_INCIDENCIA = ['Infraestructura', 'Equipamiento', 'Iluminacion', 'Limpieza', 'Seguridad'] as const;
export type CategoriaIncidencia = (typeof CATEGORIAS_INCIDENCIA)[number];

export const PRIORIDADES = ['Alta', 'Media', 'Baja'] as const;
export type PrioridadIncidencia = (typeof PRIORIDADES)[number];

export type EstadoCelda = 'libre' | 'reservado' | 'mantenimiento' | 'mireserva' | 'pasado';

/** Datos del usuario autenticado que viajan en el JWT. */
export interface UsuarioToken {
  sub: number;
  nombre: string;
  rut: string;
  correo: string;
  rol: Rol;
}
