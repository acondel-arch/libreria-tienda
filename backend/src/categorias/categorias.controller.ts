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

import { CategoriasService } from './categorias.service.js';
import { Roles } from '../auth/roles.decorator.js';

import type {
  Categoria,
} from './categorias.service.js';

@ApiTags("Categorías")
@ApiBearerAuth()
@Controller('categorias')
export class CategoriasController {

  constructor(
    private readonly categoriasService:
      CategoriasService
  ) {}

  // Listar categorías
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Listar registros", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get()
  listar(): Promise<Categoria[]> {

    return this.categoriasService.listar();
  }

  // Buscar categoría
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Consultar por ID", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @Get(':id')
  buscar(
    @Param('id', ParseIntPipe) id: number
  ): Promise<Categoria> {

    return this.categoriasService.buscar(id);
  }

  // Crear categoría
  @Roles('Administrador')
  @ApiOperation({ summary: "Crear registro", description: "Acceso: Administrador." })
  @ApiResponse({ status: 201, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiBody({ schema: {"type": "object", "properties": {"nombre": {"type": "string", "example": "Papelería"}, "descripcion": {"type": "string", "example": "Material escolar"}}, "required": ["nombre", "descripcion"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Post()
  crear(
    @Body() datos: {
      nombre: string;
      descripcion: string;
    }
  ): Promise<Categoria> {

    return this.categoriasService.crear(datos);
  }

  // Actualizar categoría
  @Roles('Administrador')
  @ApiOperation({ summary: "Actualizar registro", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @ApiBody({ schema: {"type": "object", "properties": {"nombre": {"type": "string", "example": "Papelería"}, "descripcion": {"type": "string", "example": "Material escolar"}}} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,

    @Body() datos: {
      nombre?: string;
      descripcion?: string;
    }
  ): Promise<Categoria> {

    return this.categoriasService.actualizar(
      id,
      datos
    );
  }

  // Eliminar categoría
  @Roles('Administrador')
  @ApiOperation({ summary: "Eliminar registro", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @Delete(':id')
  eliminar(
    @Param('id', ParseIntPipe) id: number
  ): Promise<{ mensaje: string }> {

    return this.categoriasService.eliminar(id);
  }
}