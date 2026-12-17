import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
} from '@nestjs/common';

import { UsuariosService } from './usuarios.service.js';
import { Roles } from '../auth/roles.decorator.js';

import type {
  Usuario,
  UsuarioPublico,
} from './usuarios.service.js';

@Roles('Administrador')
@ApiTags("Usuarios")
@ApiBearerAuth()
@Controller('usuarios')
export class UsuariosController {

  constructor(
    private readonly usuariosService: UsuariosService
  ) {}

  // Listar usuarios
  @ApiOperation({ summary: "Listar registros", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @Get()
  listar(): Promise<UsuarioPublico[]> {
    return this.usuariosService.listar();
  }

  // Buscar usuario
  @ApiOperation({ summary: "Consultar por ID", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @Get(':id')
  buscar(
    @Param('id', ParseIntPipe) id: number
  ): Promise<UsuarioPublico> {

    return this.usuariosService.buscar(id);
  }

  // Registrar usuario
  @ApiOperation({ summary: "Crear registro", description: "Acceso: Administrador." })
  @ApiResponse({ status: 201, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiBody({ schema: {"type": "object", "properties": {"nombre": {"type": "string", "example": "Usuario de prueba"}, "correo": {"type": "string", "example": "prueba@example.com", "format": "email"}, "password": {"type": "string", "example": "EjemploSeguro123!", "format": "password"}, "rol": {"type": "string", "example": "Vendedor", "enum": ["Administrador", "Vendedor"]}, "estado": {"type": "string", "example": "Activo", "enum": ["Activo", "Inactivo"]}}, "required": ["nombre", "correo", "password", "rol", "estado"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Post()
  crear(
    @Body() datos: Omit<Usuario, 'id'>
  ): Promise<UsuarioPublico> {

    return this.usuariosService.crear(datos);
  }

  // Actualizar usuario
  @ApiOperation({ summary: "Actualizar registro", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @ApiBody({ schema: {"type": "object", "properties": {"nombre": {"type": "string", "example": "Usuario de prueba"}, "correo": {"type": "string", "example": "prueba@example.com", "format": "email"}, "password": {"type": "string", "example": "EjemploSeguro123!", "format": "password"}, "rol": {"type": "string", "example": "Vendedor", "enum": ["Administrador", "Vendedor"]}, "estado": {"type": "string", "example": "Activo", "enum": ["Activo", "Inactivo"]}}} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() datos: Partial<Omit<Usuario, 'id'>>
  ): Promise<UsuarioPublico> {

    return this.usuariosService.actualizar(
      id,
      datos
    );
  }

  // Activar o desactivar usuario
  @ApiOperation({ summary: "Cambiar estado del usuario", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseIntPipe) id: number
  ): Promise<UsuarioPublico> {

    return this.usuariosService.cambiarEstado(id);
  }

  // Eliminar usuario
  @ApiOperation({ summary: "Desactivar usuario (eliminación lógica)", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @Delete(':id')
  eliminar(
    @Param('id', ParseIntPipe) id: number
  ): Promise<{ mensaje: string }> {

    return this.usuariosService.eliminar(id);
  }
}