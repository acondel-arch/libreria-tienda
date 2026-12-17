import {
  Injectable,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import { randomBytes, createHash } from 'node:crypto';
import { hash } from 'bcryptjs';
import * as nodemailer from 'nodemailer';

import { RecuperacionEntity } from './recuperacion.entity.js';
import { UsuarioEntity } from '../usuarios/usuario.entity.js';
import { IntentoLoginEntity } from './intento-login.entity.js';
import { evaluarPassword } from '../usuarios/password.util.js';

@Injectable()
export class RecuperacionService {

  constructor(
    private readonly configService: ConfigService,

    private readonly dataSource: DataSource,

    @InjectRepository(RecuperacionEntity)
    private readonly recuperaciones:
      Repository<RecuperacionEntity>,

    @InjectRepository(UsuarioEntity)
    private readonly usuarios:
      Repository<UsuarioEntity>,
  ) {}

  private generarHash(token: string): string {

    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  // Solicitar recuperación
  async solicitar(
    correo: string
  ): Promise<{ mensaje: string }> {

    if (
      typeof correo !== 'string' ||
      !correo.trim() ||
      correo.length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
    ) {
      throw new BadRequestException(
        'Ingresa un correo válido'
      );
    }

    const mensaje =
      'Si el correo está registrado, recibirás un enlace de recuperación.';

    const usuario = await this.usuarios.findOneBy({
      correo: correo.trim().toLowerCase(),
      estado: 'Activo',
    });

    if (!usuario) {
      return { mensaje };
    }

    // Limitar solicitudes repetidas
    const anterior = await this.recuperaciones.findOneBy({
      usuarioId: usuario.id,
    });

    if (
      anterior &&
      anterior.expira.getTime() > Date.now() + 14 * 60 * 1000
    ) {
      return { mensaje };
    }

    const token = randomBytes(32).toString('hex');

    const tokenHash = this.generarHash(token);

    await this.recuperaciones.upsert(
      {
        usuarioId: usuario.id,
        tokenHash,
        expira: new Date(
          Date.now() + 15 * 60 * 1000
        ),
        utilizado: false,
      },
      ['usuarioId']
    );

    const frontend =
      this.configService.getOrThrow<string>(
        'FRONTEND_URL'
      );

    const enlace = new URL('/login', frontend);

    enlace.searchParams.set('token', token);

    const transporter = nodemailer.createTransport({
      host: this.configService.getOrThrow<string>(
        'SMTP_HOST'
      ),

      port: Number(
        this.configService.getOrThrow<string>(
          'SMTP_PORT'
        )
      ),

      secure: false,
      requireTLS: true,

      auth: {
        user: this.configService.getOrThrow<string>(
          'SMTP_USER'
        ),

        pass: this.configService.getOrThrow<string>(
          'SMTP_PASS'
        ),
      },
    });

    try {

      await transporter.sendMail({

        from: {
          name: 'Librería & Tienda',
          address: this.configService.getOrThrow<string>(
            'SMTP_USER'
          ),
        },

        to: usuario.correo,

        subject: 'Recuperación de contraseña',

        text:
          `Solicitaste recuperar tu contraseña. ` +
          `Abre este enlace: ${enlace.toString()} ` +
          `El enlace vence en 15 minutos.`,

        html: `
          <div style="
            font-family:Arial;
            max-width:550px;
            margin:auto;
            padding:30px;
            border:1px solid #dddddd;
            border-radius:12px;
          ">

            <h1 style="color:#285b4b">
              Librería & Tienda
            </h1>

            <h2>Recuperación de contraseña</h2>

            <p>
              Recibimos una solicitud para restablecer
              tu contraseña.
            </p>

            <p>
              Presiona el siguiente botón para
              establecer una nueva contraseña.
            </p>

            <a href="${enlace.toString()}"
               style="
                 display:inline-block;
                 padding:14px 24px;
                 background:#285b4b;
                 color:white;
                 text-decoration:none;
                 border-radius:8px;
               ">
              Restablecer contraseña
            </a>

            <p>
              Este enlace vence en 15 minutos
              y solamente puede utilizarse una vez.
            </p>

            <p>
              Si no solicitaste este cambio,
              ignora este mensaje.
            </p>

            <hr>

            <small>
              Sistema de Gestión de Librería y Tienda
            </small>

          </div>
        `,
      });

    } catch {

      await this.recuperaciones.delete({
        usuarioId: usuario.id,
        tokenHash,
      });

      console.error(
        'No se pudo enviar el correo de recuperación'
      );

      throw new ServiceUnavailableException(
        'No se pudo enviar el correo. Intenta nuevamente.'
      );
    }

    return { mensaje };
  }

  // Restablecer contraseña
  async restablecer(
    token: string,
    password: string
  ): Promise<{ mensaje: string }> {

    if (
      typeof token !== 'string' ||
      !/^[a-f0-9]{64}$/.test(token)
    ) {
      throw new BadRequestException(
        'El enlace de recuperación no es válido'
      );
    }

    if (
      typeof password !== 'string' ||
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72 ||
      evaluarPassword(password) === 'Débil'
    ) {
      throw new BadRequestException(
        'Utiliza una contraseña intermedia o fuerte'
      );
    }

    const tokenHash = this.generarHash(token);

    await this.dataSource.transaction(
      async manager => {

        const recuperacion = await manager.findOne(
          RecuperacionEntity,
          {
            where: { tokenHash },
            lock: {
              mode: 'pessimistic_write',
            },
          }
        );

        if (
          !recuperacion ||
          recuperacion.utilizado ||
          recuperacion.expira.getTime() <= Date.now()
        ) {
          throw new BadRequestException(
            'El enlace ha expirado o ya fue utilizado'
          );
        }

        const usuario = await manager.findOneBy(
          UsuarioEntity,
          {
            id: recuperacion.usuarioId,
            estado: 'Activo',
          }
        );

        if (!usuario) {
          throw new BadRequestException(
            'No se puede recuperar esta cuenta'
          );
        }

        const passwordHash = await hash(password, 10);

        await manager.update(
          UsuarioEntity,
          usuario.id,
          {
            password: passwordHash,
          }
        );

        recuperacion.utilizado = true;

        await manager.save(recuperacion);

        // Eliminar bloqueo por intentos fallidos
        await manager.delete(
          IntentoLoginEntity,
          {
            correo: usuario.correo,
          }
        );
      }
    );

    return {
      mensaje: 'Contraseña actualizada correctamente',
    };
  }
}