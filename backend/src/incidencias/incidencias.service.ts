import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type FindOptionsWhere, Repository } from 'typeorm';
import { ahoraIso, siguienteId } from '../comun/fechas.js';
import type { CategoriaIncidencia, EstadoIncidencia, PrioridadIncidencia, UsuarioToken } from '../comun/tipos.js';
import { Incidencia, Recinto } from '../entidades.js';
import { IaService } from '../ia/ia.service.js';

const PESO_PRIORIDAD: Record<PrioridadIncidencia, number> = { Alta: 0, Media: 1, Baja: 2 };
const PESO_ESTADO: Record<EstadoIncidencia, number> = { Pendiente: 0, Revision: 1, Resuelto: 2 };

export interface FiltroIncidencias {
  estado?: EstadoIncidencia;
  categoria?: CategoriaIncidencia;
  prioridad?: PrioridadIncidencia;
  recintoId?: number;
}

@Injectable()
export class IncidenciasService {
  constructor(
    @InjectRepository(Incidencia) private readonly incidencias: Repository<Incidencia>,
    @InjectRepository(Recinto) private readonly recintos: Repository<Recinto>,
    private readonly ia: IaService,
  ) {}

  /**
   * Admin: cola priorizada (pendientes primero, luego por prioridad IA y fecha).
   * Estudiante: solo sus reportes, del mas reciente al mas antiguo.
   */
  async listar(usuario: UsuarioToken, f: FiltroIncidencias = {}) {
    const where: FindOptionsWhere<Incidencia> = {};
    if (usuario.rol !== 'admin') where.usuarioId = usuario.sub;
    if (f.estado) where.estado = f.estado;
    if (f.categoria) where.categoria = f.categoria;
    if (f.prioridad) where.prioridad = f.prioridad;
    if (f.recintoId) where.recintoId = f.recintoId;
    const lista = await this.incidencias.find({ where });
    if (usuario.rol !== 'admin') return lista.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return lista.sort(
      (a, b) =>
        PESO_ESTADO[a.estado] - PESO_ESTADO[b.estado] ||
        PESO_PRIORIDAD[a.prioridad ?? 'Media'] - PESO_PRIORIDAD[b.prioridad ?? 'Media'] ||
        b.fecha.localeCompare(a.fecha),
    );
  }

  async obtener(id: string, usuario?: UsuarioToken) {
    const inc = await this.incidencias.findOneBy({ id });
    if (!inc || (usuario && usuario.rol !== 'admin' && inc.usuarioId !== usuario.sub)) {
      throw new NotFoundException(`No existe la incidencia ${id}`);
    }
    return inc;
  }

  /** Crea el reporte y lo clasifica con IA (categoria, prioridad y confianza) en el servidor. */
  async crear(usuario: UsuarioToken, dto: { recintoId: number; descripcion: string; evidencia?: string; fecha?: string }) {
    if (!(await this.recintos.existsBy({ id: dto.recintoId }))) throw new NotFoundException(`No existe el recinto ${dto.recintoId}`);
    const ia = this.ia.clasificar(dto.descripcion);
    const fecha = dto.fecha ?? ahoraIso();
    const ids = (await this.incidencias.find({ select: { id: true } })).map((i) => i.id);
    return this.incidencias.save(
      this.incidencias.create({
        id: siguienteId('INC', ids),
        usuarioId: usuario.sub,
        alumno: usuario.nombre,
        recintoId: dto.recintoId,
        descripcion: dto.descripcion.trim(),
        fecha,
        estado: 'Pendiente',
        evidencia: dto.evidencia ?? null,
        historial: [{ fecha, estado: 'Pendiente', comentario: `Reporte recibido. IA: ${ia.categoria} / prioridad ${ia.prioridad}` }],
        categoria: ia.categoria,
        prioridad: ia.prioridad,
        confianza: Number(ia.confianza.toFixed(3)),
      }),
    );
  }

  /** El admin avanza el estado y deja constancia en el historial. */
  async cambiarEstado(id: string, estado: EstadoIncidencia, comentario?: string) {
    const inc = await this.obtener(id);
    inc.estado = estado;
    inc.historial = [...inc.historial, { fecha: ahoraIso(), estado, comentario: comentario?.trim() || `Estado cambiado a ${estado}` }];
    return this.incidencias.save(inc);
  }

  /** El admin corrige la clasificacion de la IA (human-in-the-loop). */
  async reclasificar(id: string, categoria?: CategoriaIncidencia, prioridad?: PrioridadIncidencia) {
    const inc = await this.obtener(id);
    if (categoria) inc.categoria = categoria;
    if (prioridad) inc.prioridad = prioridad;
    inc.confianza = 1;
    inc.historial = [...inc.historial, { fecha: ahoraIso(), estado: inc.estado, comentario: `Clasificacion corregida por admin: ${inc.categoria} / ${inc.prioridad}` }];
    return this.incidencias.save(inc);
  }
}
