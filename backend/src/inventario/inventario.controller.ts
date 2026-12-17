import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  Controller,
  Get,
  Post,
  Body,
} from '@nestjs/common';

import { InventarioService } from './inventario.service.js';
import { Roles } from '../auth/roles.decorator.js';

import type {
  Movimiento,
  DatosMovimiento,
  ResumenInventario,
} from './inventario.service.js';

import type {
  Producto,
} from '../productos/productos.service.js';

@ApiTags("Inventario")
@ApiBearerAuth()
@Controller('inventario')
export class InventarioController {

  constructor(
    private readonly inventarioService: InventarioService
  ) {}

  // Consultar inventario
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Consultar inventario", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get()
  listarInventario(): Promise<Producto[]> {
    return this.inventarioService.listarInventario();
  }

  // Consultar historial
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Consultar movimientos", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get('movimientos')
  listarMovimientos(): Promise<Movimiento[]> {
    return this.inventarioService.listarMovimientos();
  }

  // Consultar stock bajo
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Consultar stock bajo", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get('stock-bajo')
  stockBajo(): Promise<Producto[]> {
    return this.inventarioService.stockBajo();
  }

  // Consultar productos agotados
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Consultar productos agotados", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get('agotados')
  agotados(): Promise<Producto[]> {
    return this.inventarioService.agotados();
  }

  // Consultar resumen
  @Roles('Administrador', 'Vendedor')
  @ApiOperation({ summary: "Consultar resumen", description: "Acceso: Administrador y Vendedor." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @Get('resumen')
  resumen(): Promise<ResumenInventario> {
    return this.inventarioService.resumen();
  }

  // Registrar movimiento manual
  @Roles('Administrador')
  @ApiOperation({ summary: "Registrar movimiento de inventario", description: "Acceso: Administrador." })
  @ApiResponse({ status: 201, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiBody({ schema: {"type": "object", "properties": {"idProducto": {"type": "integer", "example": 1}, "tipo": {"type": "string", "example": "Entrada", "enum": ["Entrada", "Salida"]}, "cantidad": {"type": "integer", "example": 5}, "motivo": {"type": "string", "example": "Reposición"}}, "required": ["idProducto", "tipo", "cantidad", "motivo"]} })
  @ApiResponse({ status: 400, description: "Datos inválidos" })
  @Post('movimientos')
  registrarMovimiento(
    @Body() datos: DatosMovimiento
  ): Promise<Movimiento> {

    return this.inventarioService.registrarMovimiento(
      datos
    );
  }
}