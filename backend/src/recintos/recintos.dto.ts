import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { DEPORTES, ESTADOS_RECINTO, TIPOS_RECINTO, type Deporte, type EstadoRecinto, type TipoRecinto } from '../comun/tipos.js';
import { HORA_APERTURA, HORA_ULTIMO_BLOQUE } from '../comun/fechas.js';

export class CrearRecintoDto {
  @ApiProperty({ example: 'Cancha Futbol 7' }) @IsString() @MinLength(3) @MaxLength(60) nombre: string;
  @ApiProperty({ enum: TIPOS_RECINTO }) @IsIn(TIPOS_RECINTO) tipo: TipoRecinto;
  @ApiProperty({ enum: DEPORTES, isArray: true }) @IsArray() @ArrayMinSize(1) @IsIn(DEPORTES, { each: true }) deportes: Deporte[];
  @ApiProperty({ example: 14 }) @IsInt() @Min(1) @Max(500) capacidad: number;
  @ApiPropertyOptional({ enum: ESTADOS_RECINTO, default: 'Disponible' }) @IsOptional() @IsIn(ESTADOS_RECINTO) estado?: EstadoRecinto;
  @ApiPropertyOptional() @IsOptional() @IsString() img?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ubicacion?: string;
}

export class ActualizarRecintoDto extends PartialType(CrearRecintoDto) {}

export class EstadoRecintoDto {
  @ApiProperty({ enum: ESTADOS_RECINTO }) @IsIn(ESTADOS_RECINTO) estado: EstadoRecinto;
}

export class CrearBloqueoDto {
  @ApiProperty() @IsInt() recintoId: number;
  @ApiProperty({ example: '2026-12-20' }) @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fecha debe ser YYYY-MM-DD' }) fecha: string;
  @ApiProperty({ example: 10 }) @IsInt() @Min(HORA_APERTURA) @Max(HORA_ULTIMO_BLOQUE) hora: number;
  @ApiPropertyOptional({ example: 'Mantencion de piso' }) @IsOptional() @IsString() motivo?: string;
}
