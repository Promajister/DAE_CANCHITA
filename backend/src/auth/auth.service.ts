import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import type { UsuarioToken } from '../comun/tipos.js';
import { Usuario } from '../entidades.js';
import { LoginDto, RegistroDto } from './auth.dto.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const usuario = await this.usuarios
      .createQueryBuilder('u')
      .addSelect('u.claveHash')
      .where('lower(u.correo) = :correo', { correo: dto.correo.trim().toLowerCase() })
      .getOne();
    if (!usuario || !(await bcrypt.compare(dto.contrasena, usuario.claveHash))) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    if (dto.rol && dto.rol !== usuario.rol) {
      throw new UnauthorizedException(
        dto.rol === 'admin' ? 'Esta cuenta no es de Administrador DAE' : 'Esta cuenta es de Administrador: marca "Administrador DAE"',
      );
    }
    return this.emitir(usuario);
  }

  async registrar(dto: RegistroDto) {
    const correo = dto.correo.trim().toLowerCase();
    const existe = await this.usuarios.findOne({ where: [{ correo }, { rut: dto.rut }] });
    if (existe) throw new ConflictException('Ya existe una cuenta con ese correo o RUT');
    const usuario = await this.usuarios.save(
      this.usuarios.create({
        nombre: dto.nombre.trim(),
        rut: dto.rut,
        correo,
        carrera: dto.carrera ?? null,
        rol: 'estudiante',
        claveHash: await bcrypt.hash(dto.contrasena, 10),
      }),
    );
    return this.emitir(usuario);
  }

  async perfil(id: number) {
    const u = await this.usuarios.findOneBy({ id });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return this.publico(u);
  }

  private async emitir(u: Usuario) {
    const payload: UsuarioToken = { sub: u.id, nombre: u.nombre, rut: u.rut, correo: u.correo, rol: u.rol };
    return { token: await this.jwt.signAsync(payload), usuario: this.publico(u) };
  }

  private publico(u: Usuario) {
    return { id: u.id, nombre: u.nombre, rut: u.rut, correo: u.correo, carrera: u.carrera ?? undefined, rol: u.rol };
  }
}
