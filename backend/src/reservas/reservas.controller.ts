import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Roles, UsuarioActual } from '../comun/decoradores.js';
import { LIMITE_HORAS_SEMANA, hoy, iso } from '../comun/fechas.js';
import type { UsuarioToken } from '../comun/tipos.js';
import { CrearReservaDto, FiltroReservasDto, RechazarReservaDto } from './reservas.dto.js';
import { ReservasService } from './reservas.service.js';

@ApiTags('Reservas')
@ApiBearerAuth()
@Controller()
export class ReservasController {
  constructor(private readonly servicio: ReservasService) {}

  @Get('reservas')
  @ApiOperation({ summary: 'Admin: todas las solicitudes (con filtros). Estudiante: solo las propias' })
  listar(@UsuarioActual() u: UsuarioToken, @Query() filtros: FiltroReservasDto) {
    return this.servicio.listar(u, filtros);
  }

  @Get('reservas/uso-semanal')
  @ApiQuery({ name: 'fecha', required: false, example: '2026-12-18' })
  @ApiOperation({ summary: 'Horas usadas por el estudiante en la semana y su limite' })
  async uso(@UsuarioActual() u: UsuarioToken, @Query('fecha') fecha?: string) {
    return { usadas: await this.servicio.horasUsadasSemana(u.sub, fecha ?? iso(hoy())), limite: LIMITE_HORAS_SEMANA };
  }

  @Get('reservas/:id')
  obtener(@UsuarioActual() u: UsuarioToken, @Param('id') id: string) {
    return this.servicio.obtener(id, u);
  }

  @Roles('estudiante')
  @Post('reservas')
  @ApiOperation({ summary: 'Solicita un bloque (queda Pendiente). Aplica las reglas RF-05' })
  crear(@UsuarioActual() u: UsuarioToken, @Body() dto: CrearReservaDto) {
    return this.servicio.crear(u, dto);
  }

  @Roles('estudiante')
  @Patch('reservas/:id/cancelar')
  @ApiOperation({ summary: 'El estudiante cancela su reserva' })
  cancelar(@UsuarioActual() u: UsuarioToken, @Param('id') id: string) {
    return this.servicio.cancelar(u, id);
  }

  @Roles('admin')
  @Patch('reservas/:id/aprobar')
  @ApiOperation({ summary: 'Aprueba una solicitud Pendiente (admin)' })
  aprobar(@Param('id') id: string) {
    return this.servicio.aprobar(id);
  }

  @Roles('admin')
  @Patch('reservas/:id/rechazar')
  @ApiOperation({ summary: 'Rechaza/cancela una solicitud con motivo (admin)' })
  rechazar(@Param('id') id: string, @Body() dto: RechazarReservaDto) {
    return this.servicio.rechazar(id, dto.motivo);
  }

  @Roles('admin')
  @Patch('reservas/:id/reactivar')
  @ApiOperation({ summary: 'Vuelve a Pendiente una solicitud cancelada si el bloque sigue libre (admin)' })
  reactivar(@Param('id') id: string) {
    return this.servicio.reactivar(id);
  }

  @Get('recintos/:id/disponibilidad')
  @ApiQuery({ name: 'desde', required: false, description: 'Cualquier fecha de la semana (YYYY-MM-DD)' })
  @ApiOperation({ summary: 'Grilla semanal de bloques: libre, reservado, mantenimiento, pasado, mireserva' })
  disponibilidad(@UsuarioActual() u: UsuarioToken, @Param('id', ParseIntPipe) id: number, @Query('desde') desde?: string) {
    return this.servicio.disponibilidad(id, desde ?? iso(hoy()), u.sub);
  }
}
