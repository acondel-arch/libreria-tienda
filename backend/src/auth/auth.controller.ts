import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  HttpCode,
} from '@nestjs/common';

import { AuthService } from './auth.service.js';
import { Public } from './public.decorator.js';
import { Roles } from './roles.decorator.js';

import type {
  DatosLogin,
  RespuestaLogin,
  DatosAcceso,
} from './auth.service.js';

import type {
  UsuarioPublico,
} from '../usuarios/usuarios.service.js';

import type {
  LogAccesoEntity,
} from './log-acceso.entity.js';

interface Peticion {
  ip?: string;
  headers: {
    'user-agent'?: string;
  };
  socket?: {
    remoteAddress?: string;
  };
}

@ApiTags("Autenticación")
@Controller('auth')
export class AuthController {

  constructor(
    private readonly authService: AuthService
  ) {}

  private obtenerAcceso(
    request: Peticion
  ): DatosAcceso {

    return {
      ip: (
        request.ip ||
        request.socket?.remoteAddress ||
        'Desconocida'
      ).slice(0, 100),

      browser: (
        request.headers['user-agent'] ||
        'Desconocido'
      ).slice(0, 255),
    };
  }

  // Inicio de sesión
  @Public()
  @ApiOperation({ summary: "Iniciar sesión con CAPTCHA", description: "Acceso: Público." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiBody({ schema: {"type": "object", "properties": {"correo": {"type": "string", "example": "usuario@example.com"}, "password": {"type": "string", "example": "Contraseña de ejemplo", "format": "password"}, "captchaToken": {"type": "string", "example": "TOKEN_RECAPTCHA_VALIDO"}}, "required": ["correo", "password", "captchaToken"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @ApiResponse({ status: 401, description: "Credenciales incorrectas" })
  @ApiResponse({ status: 429, description: "Cuenta temporalmente bloqueada" })
  @Post('login')
  @HttpCode(200)
  login(
    @Body() datos: DatosLogin,
    @Req() request: Peticion
  ): Promise<RespuestaLogin> {

    return this.authService.login(
      datos,
      this.obtenerAcceso(request)
    );
  }

  // Perfil del usuario
  @ApiOperation({ summary: "Consultar perfil autenticado", description: "Acceso: Administrador y Vendedor." })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get('perfil')
  perfil(
    @Req() request: { user: UsuarioPublico }
  ): UsuarioPublico {

    return request.user;
  }

  // Cierre de sesión
  @ApiOperation({ summary: "Registrar salida de sesión", description: "Acceso: Administrador y Vendedor." })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Post('logout')
  @HttpCode(200)
  logout(
    @Req() request: Peticion & {
      user: UsuarioPublico
    }
  ): Promise<{ mensaje: string }> {

    return this.authService.cerrarSesion(
      request.user,
      this.obtenerAcceso(request)
    );
  }

  // Historial exclusivo del administrador
  @Roles('Administrador')
  @ApiOperation({ summary: "Consultar historial de accesos", description: "Acceso: Administrador." })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @Get('accesos')
  accesos(): Promise<LogAccesoEntity[]> {

    return this.authService.listarAccesos();
  }
}