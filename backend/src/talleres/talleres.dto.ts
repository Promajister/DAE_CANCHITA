import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsIn, IsInt, IsString, Matches, Max, Min, MinLength, ValidateNested } from 'class-validator';
import { DEPORTES, type Deporte } from '../comun/tipos.js';

export class InscribirDto {
  @ApiProperty({ example: 'A' })
  @Matches(/^[A-Za-z]$/, { message: 'seccion debe ser una letra (A, B, ...)' })
  seccion: string;
}

export class SeccionDto {
  @ApiProperty({ example: 'A' }) @Matches(/^[A-Za-z]$/, { message: 'El codigo de seccion es una letra' }) id: string;
  @ApiProperty({ example: 'Lunes y Miercoles' }) @IsString() @MinLength(3, { message: 'Indica los dias' }) dias: string;
  @ApiProperty({ example: '18:00 - 19:30' }) @IsString() @MinLength(3, { message: 'Indica el horario' }) hora: string;
  @ApiProperty({ example: 20 }) @IsInt() @Min(1) @Max(500) cupos: number;
}

export class GuardarTallerDto {
  @ApiProperty({ example: 'Futbol Sala' }) @IsString() @MinLength(2, { message: 'Ingresa un nombre' }) nombre: string;
  @ApiProperty({ enum: DEPORTES }) @IsIn(DEPORTES) deporte: Deporte;
  @ApiProperty({ example: 'Tarde' }) @IsString() @MinLength(3) jornada: string;
  @ApiProperty({ example: 5 }) @IsInt() recintoId: number;
  @ApiProperty({ example: 'Rodrigo Mena' }) @IsString() @MinLength(3, { message: 'Ingresa el profesor a cargo' }) profesor: string;
  @ApiProperty({ type: [SeccionDto] })
  @ValidateNested({ each: true })
  @ArrayMinSize(1, { message: 'El taller necesita al menos una seccion' })
  @Type(() => SeccionDto)
  secciones: SeccionDto[];
}
