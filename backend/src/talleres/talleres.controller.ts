import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual } from '../comun/decoradores.js';
import type { UsuarioToken } from '../comun/tipos.js';
import { GuardarTallerDto, InscribirDto } from './talleres.dto.js';
import { TalleresService } from './talleres.service.js';

@ApiTags('Talleres')
@ApiBearerAuth()
@Controller('talleres')
export class TalleresController {
  constructor(private readonly servicio: TalleresService) {}

  @Get()
  @ApiOperation({ summary: 'Talleres con secciones, cupos libres y si el usuario esta inscrito (admin: con nomina)' })
  listar(@UsuarioActual() u: UsuarioToken) {
    return this.servicio.listar(u.sub, u.rol === 'admin');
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
  @Post()
  @ApiOperation({ summary: 'Crea un taller con sus secciones (admin)' })
  crear(@Body() dto: GuardarTallerDto) {
    return this.servicio.guardar(dto);
  }

  @Roles('admin')
  @Put(':id')
  @ApiOperation({ summary: 'Actualiza un taller y sus secciones (admin)' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: GuardarTallerDto) {
    return this.servicio.guardar(dto, id);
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
