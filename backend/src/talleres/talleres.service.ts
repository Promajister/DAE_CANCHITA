import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ahoraIso } from '../comun/fechas.js';
import type { UsuarioToken } from '../comun/tipos.js';
import { Inscripcion, Seccion, Taller } from '../entidades.js';

@Injectable()
export class TalleresService {
  constructor(
    @InjectRepository(Taller) private readonly talleres: Repository<Taller>,
    @InjectRepository(Seccion) private readonly secciones: Repository<Seccion>,
    @InjectRepository(Inscripcion) private readonly inscripciones: Repository<Inscripcion>,
  ) {}

  /** Talleres con sus secciones, inscritos y cupos libres. */
  async listar(usuarioId?: number) {
    const [talleres, secciones, inscripciones] = await Promise.all([
      this.talleres.find({ order: { id: 'ASC' } }),
      this.secciones.find({ order: { codigo: 'ASC' } }),
      this.inscripciones.find(),
    ]);
    return talleres.map((t) => {
      const propias = inscripciones.filter((i) => i.tallerId === t.id);
      return {
        ...t,
        inscrito: usuarioId ? propias.find((i) => i.usuarioId === usuarioId)?.seccionPk ?? null : null,
        secciones: secciones
          .filter((s) => s.tallerId === t.id)
          .map((s) => {
            const inscritos = s.inscritosExternos + propias.filter((i) => i.seccionPk === s.pk).length;
            return { id: s.codigo, pk: s.pk, dias: s.dias, hora: s.hora, cupos: s.cupos, inscritos, libres: Math.max(0, s.cupos - inscritos) };
          }),
      };
    });
  }

  async obtener(id: number, usuarioId?: number) {
    const t = (await this.listar(usuarioId)).find((x) => x.id === id);
    if (!t) throw new NotFoundException(`No existe el taller ${id}`);
    return t;
  }

  /** Un estudiante se inscribe en una seccion con cupo; solo una seccion por taller. */
  async inscribir(usuario: UsuarioToken, tallerId: number, codigo: string) {
    const taller = await this.obtener(tallerId);
    const seccion = taller.secciones.find((s) => s.id === codigo.toUpperCase());
    if (!seccion) throw new NotFoundException(`El taller ${taller.nombre} no tiene seccion ${codigo}`);
    if (await this.inscripciones.findOneBy({ tallerId, usuarioId: usuario.sub })) {
      throw new ConflictException(`Ya estas inscrito en ${taller.nombre}`);
    }
    if (seccion.libres <= 0) throw new BadRequestException(`La seccion ${seccion.id} de ${taller.nombre} no tiene cupos`);
    await this.inscripciones.save(
      this.inscripciones.create({ tallerId, seccionPk: seccion.pk, usuarioId: usuario.sub, nombre: usuario.nombre, fecha: ahoraIso() }),
    );
    return this.obtener(tallerId, usuario.sub);
  }

  async retirar(usuario: UsuarioToken, tallerId: number) {
    const ins = await this.inscripciones.findOneBy({ tallerId, usuarioId: usuario.sub });
    if (!ins) throw new NotFoundException('No estas inscrito en este taller');
    await this.inscripciones.remove(ins);
  }

  async mios(usuarioId: number) {
    return (await this.listar(usuarioId)).filter((t) => t.inscrito !== null);
  }

  /** Nomina de alumnos con cuenta inscritos en el taller (admin). */
  async alumnos(tallerId: number) {
    await this.obtener(tallerId);
    return this.inscripciones.find({ where: { tallerId }, order: { nombre: 'ASC' } });
  }
}
