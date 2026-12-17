import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';

import {
  ExtractJwt,
  Strategy,
} from 'passport-jwt';

import { UsuariosService } from '../usuarios/usuarios.service.js';

import type {
  UsuarioPublico,
} from '../usuarios/usuarios.service.js';

export interface JwtPayload {
  sub: number;
  correo: string;
  rol: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {

  constructor(
    configService: ConfigService,
    private readonly usuariosService: UsuariosService
  ) {

    super({
      jwtFromRequest:
        ExtractJwt.fromAuthHeaderAsBearerToken(),

      ignoreExpiration: false,

      secretOrKey:
        configService.getOrThrow<string>('JWT_SECRET'),

      algorithms: ['HS256'],
    });
  }

  async validate(
    payload: JwtPayload
  ): Promise<UsuarioPublico> {

    if (
      !Number.isInteger(payload.sub) ||
      payload.sub <= 0
    ) {
      throw new UnauthorizedException(
        'Token no válido'
      );
    }

    let usuario: UsuarioPublico;

    try {

      usuario = await this.usuariosService.buscar(
        payload.sub
      );

    } catch (error) {

      if (error instanceof NotFoundException) {
        throw new UnauthorizedException(
          'Usuario no autorizado'
        );
      }

      throw error;
    }

    if (usuario.estado !== 'Activo') {
      throw new UnauthorizedException(
        'Usuario no autorizado'
      );
    }

    return usuario;
  }
}