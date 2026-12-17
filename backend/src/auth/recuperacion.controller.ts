import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  Controller,
  Post,
  Body,
  HttpCode,
} from '@nestjs/common';

import { Public } from './public.decorator.js';

import {
  RecuperacionService,
} from './recuperacion.service.js';

@ApiTags("Recuperación de contraseña")
@Controller('auth')
export class RecuperacionController {

  constructor(
    private readonly recuperacionService:
      RecuperacionService
  ) {}

  @Public()
  @ApiOperation({ summary: "Solicitar recuperación por correo", description: "Acceso: Público." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiBody({ schema: {"type": "object", "properties": {"correo": {"type": "string", "example": "usuario@example.com"}}, "required": ["correo"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Post('recuperar-password')
  @HttpCode(200)
  recuperar(
    @Body('correo') correo: string
  ): Promise<{ mensaje: string }> {

    return this.recuperacionService.solicitar(
      correo
    );
  }

  @Public()
  @ApiOperation({ summary: "Restablecer contraseña", description: "Acceso: Público." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiBody({ schema: {"type": "object", "properties": {"token": {"type": "string", "example": "TOKEN_RECIBIDO_POR_CORREO"}, "password": {"type": "string", "example": "EjemploSeguro123!", "format": "password"}}, "required": ["token", "password"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Post('restablecer-password')
  @HttpCode(200)
  restablecer(
    @Body('token') token: string,
    @Body('password') password: string
  ): Promise<{ mensaje: string }> {

    return this.recuperacionService.restablecer(
      token,
      password
    );
  }
}