import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Matches } from 'class-validator';
import { Roles, UsuarioActual } from '../comun/decoradores.js';
import type { UsuarioToken } from '../comun/tipos.js';
import { TalleresService } from './talleres.service.js';

export class InscribirDto {
  @ApiProperty({ example: 'A' })
  @Matches(/^[A-Za-z]$/, { message: 'seccion debe ser una letra (A, B, ...)' })
  seccion: string;
}

@ApiTags('Talleres')
@ApiBearerAuth()
@Controller('talleres')
export class TalleresController {
  constructor(private readonly servicio: TalleresService) {}

  @Get()
  @ApiOperation({ summary: 'Talleres con secciones, cupos libres y si el usuario esta inscrito' })
  listar(@UsuarioActual() u: UsuarioToken) {
    return this.servicio.listar(u.sub);
  }

  @Roles('estudiante')
  @Get('mios')
  mios(@UsuarioActual() u: UsuarioToken) {
    return this.servicio.mios(u.sub);
  }

  @Get(':id')
  obtener(@UsuarioActual() u: UsuarioToken, @Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtener(id, u.sub);
  }

  @Roles('admin')
  @Get(':id/alumnos')
  alumnos(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.alumnos(id);
  }

  @Roles('estudiante')
  @Post(':id/inscripcion')
  @ApiOperation({ summary: 'Inscribe al estudiante en una seccion con cupo' })
  inscribir(@UsuarioActual() u: UsuarioToken, @Param('id', ParseIntPipe) id: number, @Body() dto: InscribirDto) {
    return this.servicio.inscribir(u, id, dto.seccion);
  }

  @Roles('estudiante')
  @Delete(':id/inscripcion')
  @HttpCode(204)
  retirar(@UsuarioActual() u: UsuarioToken, @Param('id', ParseIntPipe) id: number) {
    return this.servicio.retirar(u, id);
  }
}
