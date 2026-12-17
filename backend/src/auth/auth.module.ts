import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

import { JwtStrategy } from './jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { UsuarioEntity } from '../usuarios/usuario.entity.js';

import { IntentoLoginEntity } from './intento-login.entity.js';
import { LogAccesoEntity } from './log-acceso.entity.js';

import { RecuperacionEntity } from './recuperacion.entity.js';
import { RecuperacionService } from './recuperacion.service.js';
import { RecuperacionController } from './recuperacion.controller.js';

@Module({

  imports: [

    UsuariosModule,

    TypeOrmModule.forFeature([
      UsuarioEntity,
      IntentoLoginEntity,
      LogAccesoEntity,
      RecuperacionEntity,
    ]),

    PassportModule.register({
      defaultStrategy: 'jwt',
    }),

    JwtModule.registerAsync({

      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({

        secret:
          configService.getOrThrow<string>('JWT_SECRET'),

        signOptions: {
          expiresIn: 28800,
        },

      }),
    }),
  ],

  controllers: [
    AuthController,
    RecuperacionController,
  ],

  providers: [
    AuthService,
    JwtStrategy,
    JwtAuthGuard,
    RecuperacionService,
  ],

  exports: [
    AuthService,
    JwtAuthGuard,
    JwtModule,
    PassportModule,
  ],
})
export class AuthModule {}