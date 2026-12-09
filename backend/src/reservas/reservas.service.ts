import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Not, Repository } from 'typeorm';
import {
  HORAS,
  LIMITE_HORAS_SEMANA,
  SEMANAS_RESERVABLES,
  ahoraIso,
  desdeIso,
  hoy,
  iso,
  lunesDe,
  siguienteId,
  sumarDias,
  yaPaso,
} from '../comun/fechas.js';
import type { EstadoCelda, UsuarioToken } from '../comun/tipos.js';
import { Bloqueo, Recinto, Reserva } from '../entidades.js';
import { AvisosService } from '../avisos/avisos.service.js';
import { CrearReservaDto, FiltroReservasDto } from './reservas.dto.js';

const ACTIVAS = ['Pendiente', 'Confirmada'] as const;

@Injectable()
export class ReservasService {
  constructor(
    @InjectRepository(Reserva) private readonly reservas: Repository<Reserva>,
    @InjectRepository(Recinto) private readonly recintos: Repository<Recinto>,
    @InjectRepository(Bloqueo) private readonly bloqueos: Repository<Bloqueo>,
    /** Avisos por correo al alumno (opcional para poder probar las reglas sin correo). */
    @Optional() private readonly avisos?: AvisosService,
  ) {}

  /** Cierra las reservas cuyo bloque ya termino: Confirmada → Finalizada, Pendiente → Cancelada. */
  async cerrarVencidas(): Promise<void> {
    const activas = await this.reservas.find({ where: { estado: In([...ACTIVAS]), fecha: Between('0000-01-01', iso(hoy())) } });
    const vencidas = activas.filter((r) => yaPaso(r.fecha, r.hora + 1));
    for (const r of vencidas) {
      if (r.estado === 'Confirmada') r.estado = 'Finalizada';
      else {
        r.estado = 'Cancelada';
        r.motivo = 'No fue aprobada a tiempo';
      }
    }
    if (vencidas.length) await this.reservas.save(vencidas);
    for (const r of vencidas) if (r.estado === 'Cancelada') await this.avisos?.reservaCambio(r, 'vencida');
  }

  async listar(usuario: UsuarioToken, f: FiltroReservasDto = {}) {
    await this.cerrarVencidas();
    const qb = this.reservas.createQueryBuilder('r').orderBy('r.fecha', 'DESC').addOrderBy('r.hora', 'DESC');
    if (usuario.rol !== 'admin') qb.andWhere('r.usuarioId = :uid', { uid: usuario.sub });
    if (f.estado) qb.andWhere('r.estado = :estado', { estado: f.estado });
    if (f.recintoId) qb.andWhere('r.recintoId = :rid', { rid: Number(f.recintoId) });
    if (f.fecha) qb.andWhere('r.fecha = :fecha', { fecha: f.fecha });
    if (f.q) qb.andWhere('(lower(r.alumno) LIKE :q OR lower(r.rut) LIKE :q OR lower(r.id) LIKE :q)', { q: `%${f.q.toLowerCase()}%` });
    return qb.getMany();
  }

  async obtener(id: string, usuario?: UsuarioToken) {
    const r = await this.reservas.findOneBy({ id });
    if (!r) throw new NotFoundException(`No existe la reserva ${id}`);
    if (usuario && usuario.rol !== 'admin' && r.usuarioId !== usuario.sub) throw new ForbiddenException('Esta reserva no es tuya');
    return r;
  }

  /**
   * Bloques ocupados (Pendiente/Confirmada/Finalizada) en un rango de fechas, sin datos personales.
   * Lo usa la grilla del estudiante para pintar los bloques tomados por otros alumnos.
   */
  async ocupacion(desde: string, hasta: string) {
    await this.cerrarVencidas();
    const bloques = await this.reservas.find({
      select: { id: true, recintoId: true, fecha: true, hora: true, estado: true },
      where: { fecha: Between(desde, hasta), estado: Not('Cancelada') },
    });
    const ids = (await this.reservas.find({ select: { id: true } })).map((r) => r.id);
    /** Correlativo mas alto emitido (el cliente lo usa para mostrar el ID de la proxima solicitud). */
    const ultimoCorrelativo = Math.max(0, ...ids.map((x) => Number(x.split('-')[1]) || 0));
    return { bloques, ultimoCorrelativo };
  }

  /** Horas usadas por el estudiante en la semana (lunes a domingo) que contiene `fecha`. */
  async horasUsadasSemana(usuarioId: number, fecha: string): Promise<number> {
    const lunes = lunesDe(desdeIso(fecha));
    return this.reservas.count({
      where: {
        usuarioId,
        estado: In(['Pendiente', 'Confirmada', 'Finalizada']),
        fecha: Between(iso(lunes), iso(sumarDias(lunes, 6))),
      },
    });
  }

  /**
   * Reglas de negocio de una solicitud (RF-05):
   *  1. recinto existente y Disponible
   *  2. bloque futuro y dentro de las semanas reservables
   *  3. bloque no bloqueado por mantencion
   *  4. bloque no ocupado por otra reserva activa
   *  5. el estudiante no tiene otra reserva a la misma hora
   *  6. el estudiante no supera el limite semanal de horas
   */
  async crear(usuario: UsuarioToken, dto: CrearReservaDto) {
    const recinto = await this.recintos.findOneBy({ id: dto.recintoId });
    if (!recinto) throw new NotFoundException(`No existe el recinto ${dto.recintoId}`);
    if (recinto.estado !== 'Disponible') throw new BadRequestException(`${recinto.nombre} esta en estado ${recinto.estado}`);

    if (Number.isNaN(desdeIso(dto.fecha).getTime()) || iso(desdeIso(dto.fecha)) !== dto.fecha) throw new BadRequestException('Fecha invalida');
    if (yaPaso(dto.fecha, dto.hora)) throw new BadRequestException('Ese horario ya paso');
    const limite = sumarDias(lunesDe(hoy()), SEMANAS_RESERVABLES * 7 - 1);
    if (dto.fecha > iso(limite)) throw new BadRequestException(`Solo se puede reservar hasta el ${iso(limite)}`);

    if (await this.bloqueos.findOneBy({ recintoId: dto.recintoId, fecha: dto.fecha, hora: dto.hora })) {
      throw new ConflictException('Ese bloque esta cerrado por mantencion');
    }
    const ocupada = await this.reservas.findOneBy({ recintoId: dto.recintoId, fecha: dto.fecha, hora: dto.hora, estado: In([...ACTIVAS]) });
    if (ocupada) throw new ConflictException(`${recinto.nombre} ya esta reservado a esa hora`);

    const choque = await this.reservas.findOneBy({ usuarioId: usuario.sub, fecha: dto.fecha, hora: dto.hora, estado: In([...ACTIVAS]) });
    if (choque) throw new ConflictException(`Ya tienes la reserva ${choque.id} a esa misma hora`);

    if ((await this.horasUsadasSemana(usuario.sub, dto.fecha)) >= LIMITE_HORAS_SEMANA) {
      throw new BadRequestException(`Llegaste al limite de ${LIMITE_HORAS_SEMANA} horas semanales`);
    }

    const ids = (await this.reservas.find({ select: { id: true } })).map((r) => r.id);
    return this.reservas.save(
      this.reservas.create({
        id: siguienteId('DAE', ids),
        usuarioId: usuario.sub,
        alumno: usuario.nombre,
        rut: usuario.rut,
        recintoId: dto.recintoId,
        fecha: dto.fecha,
        hora: dto.hora,
        estado: 'Pendiente',
        motivo: null,
        creadaEn: ahoraIso(),
      }),
    );
  }

  async aprobar(id: string) {
    const r = await this.obtener(id);
    if (r.estado !== 'Pendiente') throw new BadRequestException(`Solo se aprueban reservas Pendientes (esta en ${r.estado})`);
    r.estado = 'Confirmada';
    const guardada = await this.reservas.save(r);
    await this.avisos?.reservaCambio(guardada, 'aprobada');
    return guardada;
  }

  async rechazar(id: string, motivo: string) {
    const r = await this.obtener(id);
    if (r.estado !== 'Pendiente' && r.estado !== 'Confirmada') throw new BadRequestException(`No se puede rechazar una reserva ${r.estado}`);
    r.estado = 'Cancelada';
    r.motivo = motivo.trim();
    const guardada = await this.reservas.save(r);
    await this.avisos?.reservaCambio(guardada, 'rechazada');
    return guardada;
  }

  /** Vuelve a dejar Pendiente una reserva cancelada si el bloque sigue libre y no ha pasado. */
  async reactivar(id: string) {
    const r = await this.obtener(id);
    if (r.estado !== 'Cancelada') throw new BadRequestException('Solo se reactivan reservas Canceladas');
    if (yaPaso(r.fecha, r.hora)) throw new BadRequestException('Ese horario ya paso');
    const ocupada = await this.reservas.findOneBy({ id: Not(r.id), recintoId: r.recintoId, fecha: r.fecha, hora: r.hora, estado: In([...ACTIVAS]) });
    if (ocupada) throw new ConflictException(`El bloque ya fue tomado por ${ocupada.id}`);
    r.estado = 'Pendiente';
    r.motivo = null;
    const guardada = await this.reservas.save(r);
    await this.avisos?.reservaCambio(guardada, 'reactivada');
    return guardada;
  }

  /** El estudiante cancela su propia reserva activa. */
  async cancelar(usuario: UsuarioToken, id: string, motivo = 'Cancelada por el alumno') {
    const r = await this.obtener(id, usuario);
    if (r.estado !== 'Pendiente' && r.estado !== 'Confirmada') throw new BadRequestException(`No se puede cancelar una reserva ${r.estado}`);
    if (yaPaso(r.fecha, r.hora)) throw new BadRequestException('La reserva ya comenzo');
    r.estado = 'Cancelada';
    r.motivo = motivo;
    return this.reservas.save(r);
  }

  /** Grilla semanal de disponibilidad (filas = horas, columnas = lunes..domingo). */
  async disponibilidad(recintoId: number, desde: string, usuarioId?: number) {
    const recinto = await this.recintos.findOneBy({ id: recintoId });
    if (!recinto) throw new NotFoundException(`No existe el recinto ${recintoId}`);
    const lunes = lunesDe(desdeIso(desde));
    const fechas = Array.from({ length: 7 }, (_, i) => iso(sumarDias(lunes, i)));
    const rango = Between(fechas[0], fechas[6]);
    const [activas, bloqueos] = await Promise.all([
      this.reservas.find({ where: { recintoId, fecha: rango, estado: Not('Cancelada') } }),
      this.bloqueos.find({ where: { recintoId, fecha: rango } }),
    ]);
    const celdas = HORAS.map((hora) =>
      fechas.map((fecha) => {
        const reserva = activas.find((r) => r.fecha === fecha && r.hora === hora);
        let estado: EstadoCelda;
        if (reserva && usuarioId && reserva.usuarioId === usuarioId) estado = 'mireserva';
        else if (recinto.estado !== 'Disponible' || bloqueos.some((b) => b.fecha === fecha && b.hora === hora)) estado = 'mantenimiento';
        else if (yaPaso(fecha, hora)) estado = 'pasado';
        else if (reserva) estado = 'reservado';
        else estado = 'libre';
        return { fecha, hora, estado, reservaId: estado === 'mireserva' ? reserva!.id : undefined };
      }),
    );
    return { recinto, fechas, horas: HORAS, celdas, libres: celdas.flat().filter((c) => c.estado === 'libre').length };
  }
}
