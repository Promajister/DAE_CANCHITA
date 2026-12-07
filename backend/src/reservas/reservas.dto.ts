import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { HORA_APERTURA, HORA_ULTIMO_BLOQUE } from '../comun/fechas.js';
import { ESTADOS_RESERVA, type EstadoReserva } from '../comun/tipos.js';

export class CrearReservaDto {
  @ApiProperty({ example: 3 }) @IsInt() recintoId: number;
  @ApiProperty({ example: '2026-12-18' }) @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fecha debe ser YYYY-MM-DD' }) fecha: string;
  @ApiProperty({ example: 18, minimum: HORA_APERTURA, maximum: HORA_ULTIMO_BLOQUE })
  @IsInt()
  @Min(HORA_APERTURA, { message: `Los bloques empiezan a las ${HORA_APERTURA}:00` })
  @Max(HORA_ULTIMO_BLOQUE, { message: `El ultimo bloque empieza a las ${HORA_ULTIMO_BLOQUE}:00` })
  hora: number;
}

export class RechazarReservaDto {
  @ApiProperty({ example: 'Cancha reservada para campeonato' })
  @IsString()
  @MinLength(3, { message: 'Indica el motivo del rechazo' })
  @MaxLength(200)
  motivo: string;
}

export class CancelarReservaDto {
  @ApiPropertyOptional({ example: 'Tengo evaluacion ese dia' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  motivo?: string;
}

export class FiltroReservasDto {
  @ApiPropertyOptional({ enum: ESTADOS_RESERVA }) @IsOptional() @IsIn(ESTADOS_RESERVA) estado?: EstadoReserva;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d+$/) recintoId?: string;
  @ApiPropertyOptional({ example: '2026-12-18' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) fecha?: string;
  @ApiPropertyOptional({ description: 'Busca por alumno, RUT o ID' }) @IsOptional() @IsString() q?: string;
}
