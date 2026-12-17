import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  HttpException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import { compare } from 'bcryptjs';

import { UsuariosService } from '../usuarios/usuarios.service.js';

import type {
  UsuarioPublico,
} from '../usuarios/usuarios.service.js';

import { IntentoLoginEntity } from './intento-login.entity.js';
import { LogAccesoEntity } from './log-acceso.entity.js';

export interface DatosLogin {
  correo: string;
  password: string;
  captchaToken: string;
}

export interface RespuestaLogin {
  mensaje: string;
  access_token: string;
  usuario: UsuarioPublico;
}

export interface DatosAcceso {
  ip: string;
  browser: string;
}

@Injectable()
export class AuthService {

  constructor(
    private readonly usuariosService: UsuariosService,

    private readonly jwtService: JwtService,

    private readonly configService: ConfigService,

    private readonly dataSource: DataSource,

    @InjectRepository(LogAccesoEntity)
    private readonly logsRepository:
      Repository<LogAccesoEntity>,
  ) {}

  // Validar CAPTCHA desde el servidor
private async validarCaptcha(
  token: string
): Promise<void> {

  if (
    typeof token !== 'string' ||
    !token.trim()
  ) {
    throw new BadRequestException(
      'Completa la verificación CAPTCHA'
    );
  }

  const datos = new URLSearchParams();

  datos.append(
    'secret',
    this.configService.getOrThrow<string>(
      'RECAPTCHA_SECRET_KEY'
    )
  );

  datos.append('response', token);

  let resultado: {
    success: boolean;
    hostname?: string;
    'error-codes'?: string[];
  };

  try {

    const respuesta = await fetch(
      'https://www.google.com/recaptcha/api/siteverify',
      {
        method: 'POST',
        headers: {
          'Content-Type':
            'application/x-www-form-urlencoded',
        },
        body: datos.toString(),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!respuesta.ok) {
      throw new Error('Error de verificación');
    }

    resultado = await respuesta.json();

  } catch {

    throw new ServiceUnavailableException(
      'No se pudo verificar el CAPTCHA. Intenta nuevamente.'
    );
  }

  if (!resultado.success) {

    console.error(
      'Error de reCAPTCHA:',
      resultado['error-codes']
    );

    throw new BadRequestException(
      'CAPTCHA incorrecto o expirado. Verifica nuevamente.'
    );
  }

  console.log('CAPTCHA verificado correctamente');
}

  // Inicio de sesión
  async login(
    datos: DatosLogin,
    acceso: DatosAcceso
  ): Promise<RespuestaLogin> {

    if (
      !datos ||
      typeof datos.correo !== 'string' ||
      typeof datos.password !== 'string' ||
      !datos.correo.trim() ||
      datos.correo.trim().length > 150 ||
      !datos.password ||
      Buffer.byteLength(datos.password, 'utf8') > 72
    ) {
      throw new BadRequestException(
        'El correo o la contraseña no son válidos'
      );
    }

    const correo =
      datos.correo.trim().toLowerCase();

    await this.validarCaptcha(datos.captchaToken);

    const resultado = await this.dataSource.transaction(
      async manager => {

        // Crear registro de intentos si no existe
        await manager
          .createQueryBuilder()
          .insert()
          .into(IntentoLoginEntity)
          .values({
            correo,
            intentos: 0,
            bloqueadoHasta: null,
          })
          .orIgnore()
          .execute();

        // Bloquear el registro durante la validación
        const registro = await manager.findOneOrFail(
          IntentoLoginEntity,
          {
            where: { correo },
            lock: {
              mode: 'pessimistic_write',
            },
          }
        );

        const ahora = Date.now();

        // Comprobar bloqueo temporal
        if (
          registro.bloqueadoHasta &&
          registro.bloqueadoHasta.getTime() > ahora
        ) {

          const segundos = Math.ceil(
            (
              registro.bloqueadoHasta.getTime() -
              ahora
            ) / 1000
          );

          return {
            ok: false as const,
            status: 429,
            mensaje:
              `Cuenta bloqueada. Intenta nuevamente en ${segundos} segundos.`,
          };
        }

        // Reiniciar intentos cuando expire el bloqueo
        if (registro.bloqueadoHasta) {
          registro.intentos = 0;
          registro.bloqueadoHasta = null;
        }

        const usuario =
          await this.usuariosService.buscarPorCorreo(
            correo
          );

        const passwordValida = usuario
          ? await compare(
              datos.password,
              usuario.password
            )
          : false;

        // Registrar intento fallido
        if (
          !usuario ||
          !passwordValida ||
          usuario.estado !== 'Activo'
        ) {

          registro.intentos += 1;

          if (registro.intentos >= 3) {

            registro.bloqueadoHasta = new Date(
              Date.now() + 5 * 60 * 1000
            );

            await manager.save(registro);

            return {
              ok: false as const,
              status: 429,
              mensaje:
                'Has superado los 3 intentos. Cuenta bloqueada durante 5 minutos.',
            };
          }

          await manager.save(registro);

          return {
            ok: false as const,
            status: 401,
            mensaje:
              `Credenciales incorrectas. Te quedan ${3 - registro.intentos} intentos.`,
          };
        }

        // Restablecer intentos al ingresar correctamente
        registro.intentos = 0;
        registro.bloqueadoHasta = null;

        await manager.save(registro);

        const usuarioPublico: UsuarioPublico = {
          id: usuario.id,
          nombre: usuario.nombre,
          correo: usuario.correo,
          rol: usuario.rol,
          estado: usuario.estado,
        };

        const token = await this.jwtService.signAsync({
          sub: usuario.id,
          correo: usuario.correo,
          rol: usuario.rol,
        });

        // Registrar ingreso en MySQL
        await manager.save(
          manager.create(LogAccesoEntity, {
            usuarioId: usuario.id,
            usuario: usuario.nombre,
            correo: usuario.correo,
            ip: acceso.ip,
            browser: acceso.browser,
            evento: 'Ingreso',
          })
        );

        return {
          ok: true as const,
          respuesta: {
            mensaje: 'Inicio de sesión exitoso',
            access_token: token,
            usuario: usuarioPublico,
          },
        };
      }
    );

    // Lanzar el error después de guardar los intentos
    if (!resultado.ok) {

      if (resultado.status === 429) {
        throw new HttpException(
          resultado.mensaje,
          429
        );
      }

      throw new UnauthorizedException(
        resultado.mensaje
      );
    }

    return resultado.respuesta;
  }

  // Registrar cierre de sesión
  async cerrarSesion(
    usuario: UsuarioPublico,
    acceso: DatosAcceso
  ): Promise<{ mensaje: string }> {

    await this.logsRepository.save(
      this.logsRepository.create({
        usuarioId: usuario.id,
        usuario: usuario.nombre,
        correo: usuario.correo,
        ip: acceso.ip,
        browser: acceso.browser,
        evento: 'Salida',
      })
    );

    return {
      mensaje: 'Sesión cerrada correctamente',
    };
  }

  // Consultar historial de accesos
  async listarAccesos(): Promise<LogAccesoEntity[]> {

    return this.logsRepository.find({
      order: {
        id: 'DESC',
      },
    });
  }
}