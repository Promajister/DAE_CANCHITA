import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Roles, UsuarioActual } from '../comun/decoradores.js';
import {
  CATEGORIAS_INCIDENCIA,
  ESTADOS_INCIDENCIA,
  PRIORIDADES,
  type CategoriaIncidencia,
  type EstadoIncidencia,
  type PrioridadIncidencia,
  type UsuarioToken,
} from '../comun/tipos.js';
import { IncidenciasService } from './incidencias.service.js';

export class CrearIncidenciaDto {
  @ApiProperty({ example: 6 }) @IsInt() recintoId: number;
  @ApiProperty({ example: 'Hay un cable pelado en el camarin de hombres' })
  @IsString()
  @MinLength(10, { message: 'Describe el problema con al menos 10 caracteres' })
  @MaxLength(500)
  descripcion: string;
  @ApiPropertyOptional({ example: 'cable.jpg' }) @IsOptional() @IsString() @MaxLength(120) evidencia?: string;
  @ApiPropertyOptional({ example: '2026-12-07T18:30', description: 'Cuando ocurrio (por defecto: ahora)' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, { message: 'fecha debe ser YYYY-MM-DDTHH:mm' })
  fecha?: string;
}

export class EstadoIncidenciaDto {
  @ApiProperty({ enum: ESTADOS_INCIDENCIA }) @IsIn(ESTADOS_INCIDENCIA) estado: EstadoIncidencia;
  @ApiPropertyOptional({ example: 'Se asigna a mantencion DAE' }) @IsOptional() @IsString() @MaxLength(200) comentario?: string;
}

export class ReclasificarDto {
  @ApiPropertyOptional({ enum: CATEGORIAS_INCIDENCIA }) @IsOptional() @IsIn(CATEGORIAS_INCIDENCIA) categoria?: CategoriaIncidencia;
  @ApiPropertyOptional({ enum: PRIORIDADES }) @IsOptional() @IsIn(PRIORIDADES) prioridad?: PrioridadIncidencia;
}

export class FiltroIncidenciasDto {
  @ApiPropertyOptional({ enum: ESTADOS_INCIDENCIA }) @IsOptional() @IsIn(ESTADOS_INCIDENCIA) estado?: EstadoIncidencia;
  @ApiPropertyOptional({ enum: CATEGORIAS_INCIDENCIA }) @IsOptional() @IsIn(CATEGORIAS_INCIDENCIA) categoria?: CategoriaIncidencia;
  @ApiPropertyOptional({ enum: PRIORIDADES }) @IsOptional() @IsIn(PRIORIDADES) prioridad?: PrioridadIncidencia;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+$/) recintoId?: string;
}

@ApiTags('Incidencias')
@ApiBearerAuth()
@Controller('incidencias')
export class IncidenciasController {
  constructor(private readonly servicio: IncidenciasService) {}

  @Get()
  @ApiOperation({ summary: 'Admin: cola priorizada por IA. Estudiante: sus reportes' })
  listar(@UsuarioActual() u: UsuarioToken, @Query() f: FiltroIncidenciasDto) {
    return this.servicio.listar(u, { ...f, recintoId: f.recintoId ? Number(f.recintoId) : undefined });
  }

  @Get(':id')
  obtener(@UsuarioActual() u: UsuarioToken, @Param('id') id: string) {
    return this.servicio.obtener(id, u);
  }

  @Roles('estudiante')
  @Post()
  @ApiOperation({ summary: 'Reporta una incidencia; el servidor la clasifica con IA' })
  crear(@UsuarioActual() u: UsuarioToken, @Body() dto: CrearIncidenciaDto) {
    return this.servicio.crear(u, dto);
  }

  @Roles('admin')
  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string, @Body() dto: EstadoIncidenciaDto) {
    return this.servicio.cambiarEstado(id, dto.estado, dto.comentario);
  }

  @Roles('admin')
  @Patch(':id/clasificacion')
  @ApiOperation({ summary: 'Corrige la categoria/prioridad sugerida por la IA' })
  reclasificar(@Param('id') id: string, @Body() dto: ReclasificarDto) {
    return this.servicio.reclasificar(id, dto.categoria, dto.prioridad);
  }
}
