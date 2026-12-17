import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  Controller,
  Get,
  Query,
} from '@nestjs/common';

import { ReportesService } from './reportes.service.js';
import { Roles } from '../auth/roles.decorator.js';

import type {
  ResumenReporte,
  ReporteVentaDia,
  ReporteMetodoPago,
  ReporteProductoVendido,
  ReporteInventario,
  ReporteMovimientos,
} from './reportes.service.js';

@Roles('Administrador')
@ApiTags("Reportes")
@ApiBearerAuth()
@Controller('reportes')
export class ReportesController {

  constructor(
    private readonly reportesService: ReportesService
  ) {}

  @ApiOperation({ summary: "Consultar resumen", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiQuery({ name: "periodo", required: false, type: String, example: "todos" })
  @Get('resumen')
  resumen(
    @Query('periodo') periodo: string = 'todos'
  ): Promise<ResumenReporte> {

    return this.reportesService.resumen(periodo);
  }

  @ApiOperation({ summary: "Consultar ventas por día", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiQuery({ name: "periodo", required: false, type: String, example: "todos" })
  @Get('ventas-por-dia')
  ventasPorDia(
    @Query('periodo') periodo: string = 'todos'
  ): Promise<ReporteVentaDia[]> {

    return this.reportesService.ventasPorDia(periodo);
  }

  @ApiOperation({ summary: "Consultar métodos de pago", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiQuery({ name: "periodo", required: false, type: String, example: "todos" })
  @Get('metodos-pago')
  metodosPago(
    @Query('periodo') periodo: string = 'todos'
  ): Promise<ReporteMetodoPago[]> {

    return this.reportesService.metodosPago(periodo);
  }

  @ApiOperation({ summary: "Consultar productos más vendidos", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiQuery({ name: "periodo", required: false, type: String, example: "todos" })
  @Get('productos-mas-vendidos')
  productosMasVendidos(
    @Query('periodo') periodo: string = 'todos'
  ): Promise<ReporteProductoVendido[]> {

    return this.reportesService.productosMasVendidos(
      periodo
    );
  }

  @ApiOperation({ summary: "Consultar reporte de inventario", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @Get('inventario')
  inventario(): Promise<ReporteInventario> {

    return this.reportesService.inventario();
  }

  @ApiOperation({ summary: "Consultar reporte de movimientos", description: "Acceso: Administrador." })
  @ApiResponse({ status: 200, description: "Operación exitosa" })
  @ApiResponse({ status: 401, description: "No autenticado" })
  @ApiResponse({ status: 403, description: "Permisos insuficientes" })
  @ApiQuery({ name: "periodo", required: false, type: String, example: "todos" })
  @Get('movimientos')
  movimientos(
    @Query('periodo') periodo: string = 'todos'
  ): Promise<ReporteMovimientos> {

    return this.reportesService.movimientos(periodo);
  }
}