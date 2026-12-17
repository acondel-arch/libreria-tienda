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

import { ProductosService } from './productos.service.js';
import { Roles } from '../auth/roles.decorator.js';

import type { Producto } from './productos.service.js';

@ApiTags("Productos")
@ApiBearerAuth()
@Controller('productos')
export class ProductosController {

  constructor(
    private readonly productosService: ProductosService
  ) {}

  // Consultar todos los productos
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Listar registros", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get()
  listar(): Promise<Producto[]> {
    return this.productosService.listar();
  }

  // Buscar producto
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Consultar por ID", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @Get(':id')
  buscar(
    @Param('id', ParseIntPipe) id: number
  ): Promise<Producto> {
    return this.productosService.buscar(id);
  }

  // Crear producto
  @Roles('Administrador')
  @ApiOperation({ summary: "Crear registro", description: "Acceso: Administrador." })
  @ApiResponse({ status: 201, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiBody({ schema: {"type": "object", "properties": {"nombre": {"type": "string", "example": "Cuaderno"}, "categoriaId": {"type": "integer", "example": 1}, "precio": {"type": "number", "example": 15.5}, "stock": {"type": "integer", "example": 20}}, "required": ["nombre", "categoriaId", "precio", "stock"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Post()
  crear(
    @Body() datos: Omit<Producto, 'id'>
  ): Promise<Producto> {
    return this.productosService.crear(datos);
  }

  // Actualizar producto
  @Roles('Administrador')
  @ApiOperation({ summary: "Actualizar registro", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @ApiBody({ schema: {"type": "object", "properties": {"nombre": {"type": "string", "example": "Cuaderno"}, "categoriaId": {"type": "integer", "example": 1}, "precio": {"type": "number", "example": 15.5}, "stock": {"type": "integer", "example": 20}}} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() datos: Partial<Omit<Producto, 'id'>>
  ): Promise<Producto> {
    return this.productosService.actualizar(id, datos);
  }

  // Eliminar producto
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
    return this.productosService.eliminar(id);
  }
}