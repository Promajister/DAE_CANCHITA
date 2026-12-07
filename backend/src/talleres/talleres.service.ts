import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ahoraIso } from '../comun/fechas.js';
import type { UsuarioToken } from '../comun/tipos.js';
import type { GuardarTallerDto } from './talleres.dto.js';
import { Inscripcion, Seccion, Taller } from '../entidades.js';

@Injectable()
export class TalleresService {
  constructor(
    @InjectRepository(Taller) private readonly talleres: Repository<Taller>,
    @InjectRepository(Seccion) private readonly secciones: Repository<Seccion>,
    @InjectRepository(Inscripcion) private readonly inscripciones: Repository<Inscripcion>,
  ) {}

  /** Talleres con sus secciones, inscritos y cupos libres. */
  async listar(usuarioId?: number, conAlumnos = false) {
    const [talleres, secciones, inscripciones] = await Promise.all([
      this.talleres.find({ order: { id: 'ASC' } }),
      this.secciones.find({ order: { codigo: 'ASC' } }),
      this.inscripciones.find({ order: { nombre: 'ASC' } }),
    ]);
    return talleres.map((t) => {
      const propias = inscripciones.filter((i) => i.tallerId === t.id);
      const delTaller = secciones.filter((s) => s.tallerId === t.id);
      const mia = usuarioId ? propias.find((i) => i.usuarioId === usuarioId) : undefined;
      return {
        ...t,
        /** Codigo de la seccion en que esta inscrito el usuario (o null). */
        inscrito: mia ? (delTaller.find((s) => s.pk === mia.seccionPk)?.codigo ?? null) : null,
        alumnos: conAlumnos ? propias.map((i) => i.nombre) : [],
        secciones: delTaller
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

  /**
   * Crea o actualiza un taller y sus secciones (admin). Las secciones se identifican por codigo;
   * no se puede quitar una seccion con inscritos ni dejar cupos por debajo de los inscritos.
   */
  async guardar(dto: GuardarTallerDto, id?: number) {
    const actual = id ? await this.obtener(id) : undefined;
    const codigos = dto.secciones.map((s) => s.id.toUpperCase());
    if (new Set(codigos).size !== codigos.length) throw new BadRequestException('Hay secciones con el mismo codigo');
    for (const s of actual?.secciones ?? []) {
      const nueva = dto.secciones.find((x) => x.id.toUpperCase() === s.id);
      if (!nueva && s.inscritos > 0) throw new BadRequestException(`La seccion ${s.id} tiene inscritos y no se puede quitar`);
      if (nueva && nueva.cupos < s.inscritos) throw new BadRequestException(`La seccion ${s.id} ya tiene ${s.inscritos} inscritos`);
    }
    const { secciones, ...datos } = dto;
    const taller = await this.talleres.save(this.talleres.create({ ...datos, id }));
    for (const s of actual?.secciones ?? []) {
      if (!codigos.includes(s.id)) await this.secciones.delete({ pk: s.pk });
    }
    for (const s of secciones) {
      const previa = actual?.secciones.find((x) => x.id === s.id.toUpperCase());
      await this.secciones.save(
        this.secciones.create({ pk: previa?.pk, tallerId: taller.id, codigo: s.id.toUpperCase(), dias: s.dias, hora: s.hora, cupos: s.cupos }),
      );
    }
    return (await this.listar(undefined, true)).find((t) => t.id === taller.id)!;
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
