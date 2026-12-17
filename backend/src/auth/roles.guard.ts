import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { ROLES_KEY } from './roles.decorator.js';

import type { Rol } from './roles.decorator.js';

import type {
  UsuarioPublico,
} from '../usuarios/usuarios.service.js';

@Injectable()
export class RolesGuard implements CanActivate {

  constructor(
    private readonly reflector: Reflector
  ) {}

  canActivate(context: ExecutionContext): boolean {

    const rolesPermitidos =
      this.reflector.getAllAndOverride<Rol[]>(
        ROLES_KEY,
        [
          context.getHandler(),
          context.getClass(),
        ]
      );

    // Si no se especificaron roles
    if (!rolesPermitidos || rolesPermitidos.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: UsuarioPublico }>();

    const usuario = request.user;

    // Comprobar los permisos
    if (
      !usuario ||
      !rolesPermitidos.includes(usuario.rol)
    ) {
      throw new ForbiddenException(
        'No tienes permisos para realizar esta operación'
      );
    }

    return true;
  }
}