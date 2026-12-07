import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Roles } from '../comun/decoradores.js';
import { ActualizarRecintoDto, CrearBloqueoDto, CrearRecintoDto, EstadoRecintoDto } from './recintos.dto.js';
import { RecintosService } from './recintos.service.js';

@ApiTags('Recintos')
@ApiBearerAuth()
@Controller()
export class RecintosController {
  constructor(private readonly servicio: RecintosService) {}

  @Get('recintos')
  @ApiOperation({ summary: 'Catalogo de recintos deportivos' })
  listar() {
    return this.servicio.listar();
  }

  @Get('recintos/:id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtener(id);
  }

  @Roles('admin')
  @Post('recintos')
  @ApiOperation({ summary: 'Crea un recinto (admin)' })
  crear(@Body() dto: CrearRecintoDto) {
    return this.servicio.crear(dto);
  }

  @Roles('admin')
  @Patch('recintos/:id')
  @ApiOperation({ summary: 'Edita un recinto (admin)' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarRecintoDto) {
    return this.servicio.actualizar(id, dto);
  }

  @Roles('admin')
  @Patch('recintos/:id/estado')
  @ApiOperation({ summary: 'Cambia el estado: Disponible, Mantenimiento o Bloqueado (admin)' })
  estado(@Param('id', ParseIntPipe) id: number, @Body() dto: EstadoRecintoDto) {
    return this.servicio.cambiarEstado(id, dto.estado);
  }

  @Get('bloqueos')
  @ApiQuery({ name: 'recintoId', required: false })
  bloqueos(@Query('recintoId') recintoId?: string) {
    return this.servicio.listarBloqueos(recintoId ? Number(recintoId) : undefined);
  }

  @Roles('admin')
  @Post('bloqueos')
  @ApiOperation({ summary: 'Bloquea un bloque horario por mantencion (admin)' })
  crearBloqueo(@Body() dto: CrearBloqueoDto) {
    return this.servicio.crearBloqueo(dto);
  }

  @Roles('admin')
  @Delete('bloqueos/:id')
  @HttpCode(204)
  eliminarBloqueo(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.eliminarBloqueo(id);
  }
}
