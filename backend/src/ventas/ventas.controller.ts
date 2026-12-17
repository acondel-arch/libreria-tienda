import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  Req,
} from '@nestjs/common';

import { VentasService } from './ventas.service.js';
import { Roles } from '../auth/roles.decorator.js';

import type {
  Venta,
  DatosVenta,
  ResumenVentas,
} from './ventas.service.js';

import type {
  UsuarioPublico,
} from '../usuarios/usuarios.service.js';

@ApiTags("Ventas")
@ApiBearerAuth()
@Controller('ventas')
@Roles('Administrador', 'Vendedor')
export class VentasController {

  constructor(
    private readonly ventasService: VentasService
  ) {}

  // Listar todas las ventas
  @ApiOperation({ summary: "Listar registros", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get()
  listar(): Promise<Venta[]> {
    return this.ventasService.listar();
  }

  // Consultar resumen
  @ApiOperation({ summary: "Consultar resumen", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get('resumen')
  resumen(): Promise<ResumenVentas> {
    return this.ventasService.resumen();
  }

  // Buscar venta por ID
  @ApiOperation({ summary: "Consultar por ID", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiParam({ name: "id", type: Number, example: 1 })
  @ApiResponse({ status: 404, description: "Registro no encontrado" })
  @Get(':id')
  buscar(
    @Param('id', ParseIntPipe) id: number
  ): Promise<Venta> {
    return this.ventasService.buscar(id);
  }

  // Registrar venta con usuario autenticado
  @ApiOperation({ summary: "Registrar venta", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 201, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiBody({ schema: {"type": "object", "properties": {"cliente": {"type": "string", "example": "Consumidor final"}, "metodoPago": {"type": "string", "example": "Efectivo"}, "productos": {"type": "array", "items": {"type": "object", "properties": {"idProducto": {"type": "integer", "example": 1}, "cantidad": {"type": "integer", "example": 2}}, "required": ["idProducto", "cantidad"]}}}, "required": ["cliente", "metodoPago", "productos"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Post()
  registrar(
    @Body() datos: Omit<DatosVenta, 'usuarioId'>,

    @Req() request: {
      user: UsuarioPublico;
    }

  ): Promise<Venta> {

    return this.ventasService.registrar({
      ...datos,
      usuarioId: request.user.id,
    });
  }
}