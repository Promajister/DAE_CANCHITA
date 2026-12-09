import { Body, Controller, Get, HttpCode, Module, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IsBoolean } from 'class-validator';
import { Roles, UsuarioActual } from '../comun/decoradores.js';
import type { UsuarioToken } from '../comun/tipos.js';
import { Correo, Evento, Recinto, Reserva, Usuario } from '../entidades.js';
import { AvisosService } from './avisos.service.js';
import { CorreoService } from './correo.service.js';

export class PreferenciasDto {
  @ApiProperty({ description: 'Correo cuando una reserva es aprobada o cancelada' }) @IsBoolean() correo: boolean;
  @ApiProperty({ description: 'Recordatorio 1 hora antes de la reserva' }) @IsBoolean() recordatorio: boolean;
  @ApiProperty({ description: 'Resumen semanal cada lunes' }) @IsBoolean() resumen: boolean;
}

@ApiTags('Avisos')
@ApiBearerAuth()
@Controller('avisos')
export class AvisosController {
  constructor(
    private readonly avisos: AvisosService,
    private readonly correo: CorreoService,
  ) {}

  @Get('preferencias')
  preferencias(@UsuarioActual() u: UsuarioToken) {
    return this.avisos.preferencias(u.sub);
  }

  @Put('preferencias')
  @ApiOperation({ summary: 'Guarda que avisos por correo quiere recibir el usuario' })
  guardar(@UsuarioActual() u: UsuarioToken, @Body() dto: PreferenciasDto) {
    return this.avisos.guardarPreferencias(u.sub, dto);
  }

  @Get('correos')
  @ApiOperation({ summary: 'Bandeja: ultimos correos enviados al usuario (admin: todos)' })
  async correos(@UsuarioActual() u: UsuarioToken) {
    return { modo: this.correo.modo, correos: await this.correo.bandeja(u.rol === 'admin' ? undefined : u.sub) };
  }

  @Post('prueba')
  @ApiOperation({ summary: 'Envia un correo de prueba al usuario conectado' })
  prueba(@UsuarioActual() u: UsuarioToken) {
    return this.avisos.prueba(u.sub);
  }

  @Roles('admin')
  @Post('recordatorios')
  @HttpCode(200)
  @ApiOperation({ summary: 'Ejecuta ahora el envio de recordatorios (normalmente corre cada minuto)' })
  async recordatorios() {
    return { enviados: await this.avisos.enviarRecordatorios() };
  }

  @Roles('admin')
  @Post('resumen-semanal')
  @HttpCode(200)
  @ApiOperation({ summary: 'Envia ahora el resumen semanal a quienes lo tienen activado (normalmente los lunes)' })
  async resumen() {
    return { enviados: await this.avisos.enviarResumenSemanal() };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Reserva, Recinto, Evento, Correo])],
  controllers: [AvisosController],
  providers: [AvisosService, CorreoService],
  exports: [AvisosService],
})
export class AvisosModule {}
