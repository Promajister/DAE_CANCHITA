import { Column, Entity, Index, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';
import type {
  CategoriaIncidencia,
  Deporte,
  EstadoIncidencia,
  EstadoRecinto,
  EstadoReserva,
  PrioridadIncidencia,
  Rol,
  TipoRecinto,
} from './comun/tipos.js';

/**
 * Modelo de datos persistente (TypeORM).
 * Las relaciones se guardan como claves foraneas numericas (recintoId, usuarioId)
 * para mantener las consultas simples y explicitas.
 */

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn() id: number;
  @Column('text') nombre: string;
  @Index({ unique: true }) @Column('text') rut: string;
  @Index({ unique: true }) @Column('text') correo: string;
  @Column('text', { nullable: true }) carrera: string | null;
  @Column('text') rol: Rol;
  @Column('text', { select: false }) claveHash: string;
  /** Preferencias de avisos por correo (pantalla Configuraciones). */
  @Column('boolean', { default: true }) avisoCorreo: boolean;
  @Column('boolean', { default: true }) avisoRecordatorio: boolean;
  @Column('boolean', { default: false }) avisoResumen: boolean;
}

@Entity('recintos')
export class Recinto {
  @PrimaryGeneratedColumn() id: number;
  @Column('text') nombre: string;
  @Column('text') tipo: TipoRecinto;
  @Column('simple-json') deportes: Deporte[];
  @Column('integer') capacidad: number;
  @Column('text') estado: EstadoRecinto;
  @Column('text', { default: '' }) img: string;
  @Column('text', { default: '' }) ubicacion: string;
}

/** Bloque horario cerrado por mantencion o uso institucional. */
@Entity('bloqueos')
@Index(['recintoId', 'fecha', 'hora'], { unique: true })
export class Bloqueo {
  @PrimaryGeneratedColumn() id: number;
  @Column('integer') recintoId: number;
  @Column('text') fecha: string;
  @Column('integer') hora: number;
  @Column('text', { default: '' }) motivo: string;
}

@Entity('reservas')
@Index(['recintoId', 'fecha', 'hora'])
export class Reserva {
  @PrimaryColumn('text') id: string; // DAE-001
  @Column('integer') usuarioId: number;
  @Column('text') alumno: string;
  @Column('text') rut: string;
  @Column('integer') recintoId: number;
  @Column('text') fecha: string; // YYYY-MM-DD
  @Column('integer') hora: number; // 8..22
  @Column('text') estado: EstadoReserva;
  @Column('text', { nullable: true }) motivo: string | null;
  @Column('text') creadaEn: string;
  /** true cuando ya se envio el recordatorio de 1 hora antes. */
  @Column('boolean', { default: false }) recordatorioEnviado: boolean;
}

@Entity('talleres')
export class Taller {
  @PrimaryGeneratedColumn() id: number;
  @Column('text') nombre: string;
  @Column('text') deporte: Deporte;
  @Column('text') jornada: string;
  @Column('integer') recintoId: number;
  @Column('text') profesor: string;
}

@Entity('secciones')
export class Seccion {
  @PrimaryGeneratedColumn() pk: number;
  @Column('integer') tallerId: number;
  @Column('text') codigo: string; // A, B...
  @Column('text') dias: string;
  @Column('text') hora: string;
  @Column('integer') cupos: number;
  /** Inscritos historicos que no tienen cuenta en el sistema (datos de origen). */
  @Column('integer', { default: 0 }) inscritosExternos: number;
}

@Entity('inscripciones')
@Index(['tallerId', 'usuarioId'], { unique: true })
export class Inscripcion {
  @PrimaryGeneratedColumn() id: number;
  @Column('integer') tallerId: number;
  @Column('integer') seccionPk: number;
  @Column('integer') usuarioId: number;
  @Column('text') nombre: string;
  @Column('text') fecha: string;
}

export interface Movimiento {
  fecha: string;
  estado: EstadoIncidencia;
  comentario: string;
}

@Entity('incidencias')
export class Incidencia {
  @PrimaryColumn('text') id: string; // INC-001
  @Column('integer', { nullable: true }) usuarioId: number | null;
  @Column('text') alumno: string;
  @Column('integer') recintoId: number;
  @Column('text') descripcion: string;
  @Column('text') fecha: string;
  @Column('text') estado: EstadoIncidencia;
  @Column('text', { nullable: true }) evidencia: string | null;
  @Column('simple-json') historial: Movimiento[];
  @Column('text', { nullable: true }) categoria: CategoriaIncidencia | null;
  @Column('text', { nullable: true }) prioridad: PrioridadIncidencia | null;
  @Column('real', { nullable: true }) confianza: number | null;
}

@Entity('eventos')
export class Evento {
  @PrimaryGeneratedColumn() id: number;
  @Column('text') titulo: string;
  @Column('text') fecha: string;
  @Column('text') deporte: Deporte;
  @Column('text') lugar: string;
  @Column('text') descripcion: string;
  @Column('text', { default: '' }) img: string;
}

@Entity('intereses_evento')
@Index(['eventoId', 'usuarioId'], { unique: true })
export class InteresEvento {
  @PrimaryGeneratedColumn() id: number;
  @Column('integer') eventoId: number;
  @Column('integer') usuarioId: number;
}

export type TipoCorreo = 'reserva' | 'recordatorio' | 'resumen' | 'prueba';

/** Registro de cada correo enviado por el sistema (bandeja visible desde Configuraciones). */
@Entity('correos')
@Index(['usuarioId', 'enviadoEn'])
export class Correo {
  @PrimaryGeneratedColumn() id: number;
  @Column('integer') usuarioId: number;
  @Column('text') para: string;
  @Column('text') asunto: string;
  @Column('text') texto: string;
  @Column('text') tipo: TipoCorreo;
  @Column('text') enviadoEn: string;
  /** Como se entrego: 'smtp' (servidor real) o 'local' (guardado como .eml, modo desarrollo). */
  @Column('text') entrega: string;
}

export const ENTIDADES = [Correo, Usuario, Recinto, Bloqueo, Reserva, Taller, Seccion, Inscripcion, Incidencia, Evento, InteresEvento];
