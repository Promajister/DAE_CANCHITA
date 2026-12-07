import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Publico, UsuarioActual } from '../comun/decoradores.js';
import type { UsuarioToken } from '../comun/tipos.js';
import { LoginDto, RegistroDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';

@ApiTags('Autenticacion')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Publico()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Inicia sesion y devuelve un JWT' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Publico()
  @Post('registro')
  @ApiOperation({ summary: 'Crea una cuenta de estudiante con correo institucional' })
  registro(@Body() dto: RegistroDto) {
    return this.auth.registrar(dto);
  }

  @ApiBearerAuth()
  @Get('perfil')
  @ApiOperation({ summary: 'Datos del usuario autenticado' })
  perfil(@UsuarioActual() u: UsuarioToken) {
    return this.auth.perfil(u.sub);
  }
}
