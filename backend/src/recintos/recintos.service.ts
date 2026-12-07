import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { EstadoRecinto } from '../comun/tipos.js';
import { Bloqueo, Recinto } from '../entidades.js';
import { ActualizarRecintoDto, CrearBloqueoDto, CrearRecintoDto } from './recintos.dto.js';

@Injectable()
export class RecintosService {
  constructor(
    @InjectRepository(Recinto) private readonly recintos: Repository<Recinto>,
    @InjectRepository(Bloqueo) private readonly bloqueos: Repository<Bloqueo>,
  ) {}

  listar() {
    return this.recintos.find({ order: { id: 'ASC' } });
  }

  async obtener(id: number) {
    const r = await this.recintos.findOneBy({ id });
    if (!r) throw new NotFoundException(`No existe el recinto ${id}`);
    return r;
  }

  async crear(dto: CrearRecintoDto) {
    await this.nombreUnico(dto.nombre);
    return this.recintos.save(
      this.recintos.create({ ...dto, estado: dto.estado ?? 'Disponible', img: dto.img ?? '', ubicacion: dto.ubicacion ?? '' }),
    );
  }

  async actualizar(id: number, dto: ActualizarRecintoDto) {
    const r = await this.obtener(id);
    if (dto.nombre && dto.nombre !== r.nombre) await this.nombreUnico(dto.nombre);
    return this.recintos.save({ ...r, ...dto });
  }

  async cambiarEstado(id: number, estado: EstadoRecinto) {
    const r = await this.obtener(id);
    r.estado = estado;
    return this.recintos.save(r);
  }

  listarBloqueos(recintoId?: number) {
    return this.bloqueos.find({ where: recintoId ? { recintoId } : {}, order: { fecha: 'ASC', hora: 'ASC' } });
  }

  async crearBloqueo(dto: CrearBloqueoDto) {
    await this.obtener(dto.recintoId);
    if (await this.bloqueos.findOneBy({ recintoId: dto.recintoId, fecha: dto.fecha, hora: dto.hora })) {
      throw new ConflictException('Ese bloque ya esta bloqueado');
    }
    return this.bloqueos.save(this.bloqueos.create({ ...dto, motivo: dto.motivo ?? '' }));
  }

  async eliminarBloqueo(id: number) {
    const res = await this.bloqueos.delete({ id });
    if (!res.affected) throw new NotFoundException(`No existe el bloqueo ${id}`);
  }

  private async nombreUnico(nombre: string) {
    const existe = await this.recintos.createQueryBuilder('r').where('lower(r.nombre) = :n', { n: nombre.trim().toLowerCase() }).getOne();
    if (existe) throw new ConflictException(`Ya existe un recinto llamado "${existe.nombre}"`);
  }
}
