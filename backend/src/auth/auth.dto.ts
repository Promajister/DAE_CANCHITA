import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ROLES, type Rol } from '../comun/tipos.js';

export class LoginDto {
  @ApiProperty({ example: 'pedro.porro@alumnos.uta.cl' })
  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
  correo: string;

  @ApiProperty({ example: 'clave1234' })
  @IsString()
  @MinLength(4, { message: 'La contraseña debe tener al menos 4 caracteres' })
  contrasena: string;

  @ApiPropertyOptional({ enum: ROLES, description: 'Rol con el que se quiere ingresar (se valida contra el del usuario)' })
  @IsOptional()
  @IsIn(ROLES)
  rol?: Rol;
}

export class RegistroDto {
  @ApiProperty({ example: 'Camila Rojas' })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  nombre: string;

  @ApiProperty({ example: '20.111.222-3' })
  @Matches(/^\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]$/, { message: 'RUT con formato invalido (ej: 20.111.222-3)' })
  rut: string;

  @ApiProperty({ example: 'camila.rojas@alumnos.uta.cl' })
  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
  @Matches(/@alumnos\.uta\.cl$/i, { message: 'Usa tu correo institucional @alumnos.uta.cl' })
  correo: string;

  @ApiProperty({ example: 'clave1234' })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  contrasena: string;

  @ApiPropertyOptional({ example: 'Ingenieria Civil en Computacion e Informatica' })
  @IsOptional()
  @IsString()
  carrera?: string;
}
