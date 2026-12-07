import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Rol, UsuarioToken } from './tipos.js';

export const ES_PUBLICO = 'esPublico';
/** Marca una ruta que no requiere token. */
export const Publico = () => SetMetadata(ES_PUBLICO, true);

export const ROLES_KEY = 'roles';
/** Restringe una ruta a ciertos roles. */
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);

/** Inyecta el usuario autenticado (payload del JWT). */
export const UsuarioActual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioToken => ctx.switchToHttp().getRequest().usuario,
);
