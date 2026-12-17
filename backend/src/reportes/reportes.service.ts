import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import { ProductosService } from '../productos/productos.service.js';
import { VentasService } from '../ventas/ventas.service.js';
import { InventarioService } from '../inventario/inventario.service.js';

import type { Producto } from '../productos/productos.service.js';
import type { Venta } from '../ventas/ventas.service.js';

import type {
  Movimiento,
  ResumenInventario,
} from '../inventario/inventario.service.js';

export type Periodo = 'todos' | 'hoy' | 'mes';

// Interfaces de los reportes

export interface ResumenReporte {
  periodo: string;
  totalVentas: number;
  ingresosTotales: number;
  unidadesVendidas: number;
  ventaPromedio: number;
  totalProductos: number;
  productosBajoStock: number;
  productosAgotados: number;
  totalMovimientos: number;
}

export interface ReporteVentaDia {
  fecha: string;
  cantidadVentas: number;
  ingresos: number;
}

export interface ReporteMetodoPago {
  metodoPago: 'Efectivo' | 'QR' | 'Transferencia';
  cantidadVentas: number;
  ingresos: number;
}

export interface ReporteProductoVendido {
  id: number;
  nombre: string;
  cantidadVendida: number;
  ingresos: number;
}

export interface ProductoInventario extends Producto {
  valorStock: number;
  estado: 'Agotado' | 'Stock bajo' | 'Disponible';
}

export interface ReporteInventario {
  resumen: ResumenInventario;
  productos: ProductoInventario[];
  alertas: Producto[];
}

export interface ReporteMovimientos {
  periodo: string;
  totalMovimientos: number;
  totalEntradas: number;
  totalSalidas: number;
  unidadesEntrada: number;
  unidadesSalida: number;
  movimientos: Movimiento[];
}

@Injectable()
export class ReportesService {

  constructor(
    private readonly productosService: ProductosService,
    private readonly ventasService: VentasService,
    private readonly inventarioService: InventarioService
  ) {}

  // Obtener fecha según el horario de Bolivia
  private obtenerFecha(fecha: string | Date): string {

    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date(fecha));

    const anio = partes.find(
      p => p.type === 'year'
    )?.value;

    const mes = partes.find(
      p => p.type === 'month'
    )?.value;

    const dia = partes.find(
      p => p.type === 'day'
    )?.value;

    return `${anio}-${mes}-${dia}`;
  }

  // Validar periodo
  private validarPeriodo(periodo: string): void {

    if (!['todos', 'hoy', 'mes'].includes(periodo)) {
      throw new BadRequestException(
        'El periodo debe ser todos, hoy o mes'
      );
    }
  }

  // Comprobar si una fecha pertenece al periodo
  private pertenecePeriodo(
    fecha: string,
    periodo: string
  ): boolean {

    const hoy = this.obtenerFecha(new Date());
    const fechaRegistro = this.obtenerFecha(fecha);

    if (periodo === 'hoy') {
      return fechaRegistro === hoy;
    }

    if (periodo === 'mes') {
      return fechaRegistro.slice(0, 7) ===
        hoy.slice(0, 7);
    }

    return true;
  }

  // Filtrar ventas
  private async filtrarVentas(
    periodo: string
  ): Promise<Venta[]> {

    this.validarPeriodo(periodo);

    const ventas = await this.ventasService.listar();

    return ventas.filter(
      venta => this.pertenecePeriodo(
        venta.fecha,
        periodo
      )
    );
  }

  // Redondear valores monetarios
  private dinero(valor: number): number {
    return Number(valor.toFixed(2));
  }

  // Resumen general
  async resumen(
    periodo: string = 'todos'
  ): Promise<ResumenReporte> {

    const ventas = await this.filtrarVentas(periodo);

    const productos =
      await this.productosService.listar();

    const movimientos =
      (await this.inventarioService.listarMovimientos())
        .filter(
          m => this.pertenecePeriodo(m.fecha, periodo)
        );

    const ingresos = ventas.reduce(
      (suma, venta) => suma + venta.total,
      0
    );

    const unidadesVendidas = ventas.reduce(
      (suma, venta) =>
        suma + venta.productos.reduce(
          (cantidad, p) => cantidad + p.cantidad,
          0
        ),
      0
    );

    return {
      periodo,

      totalVentas: ventas.length,

      ingresosTotales: this.dinero(ingresos),

      unidadesVendidas,

      ventaPromedio: ventas.length > 0
        ? this.dinero(ingresos / ventas.length)
        : 0,

      totalProductos: productos.length,

      productosBajoStock: productos.filter(
        p => p.stock > 0 && p.stock <= 10
      ).length,

      productosAgotados: productos.filter(
        p => p.stock === 0
      ).length,

      totalMovimientos: movimientos.length,
    };
  }

  // Reporte de ventas por día
  async ventasPorDia(
    periodo: string = 'todos'
  ): Promise<ReporteVentaDia[]> {

    const ventas = await this.filtrarVentas(periodo);

    const agrupadas = new Map<
      string,
      ReporteVentaDia
    >();

    for (const venta of ventas) {

      const fecha = this.obtenerFecha(venta.fecha);

      const registro = agrupadas.get(fecha) || {
        fecha,
        cantidadVentas: 0,
        ingresos: 0,
      };

      registro.cantidadVentas++;

      registro.ingresos += venta.total;

      agrupadas.set(fecha, registro);
    }

    return Array.from(agrupadas.values())
      .map(registro => ({
        ...registro,
        ingresos: this.dinero(registro.ingresos),
      }))
      .sort(
        (a, b) => a.fecha.localeCompare(b.fecha)
      );
  }

  // Reporte por método de pago
  async metodosPago(
    periodo: string = 'todos'
  ): Promise<ReporteMetodoPago[]> {

    const ventas = await this.filtrarVentas(periodo);

    const metodos = [
      'Efectivo',
      'QR',
      'Transferencia',
    ] as const;

    return metodos.map(metodo => {

      const filtradas = ventas.filter(
        v => v.metodoPago === metodo
      );

      return {
        metodoPago: metodo,

        cantidadVentas: filtradas.length,

        ingresos: this.dinero(
          filtradas.reduce(
            (suma, venta) => suma + venta.total,
            0
          )
        ),
      };
    });
  }

  // Cinco productos más vendidos
  async productosMasVendidos(
    periodo: string = 'todos'
  ): Promise<ReporteProductoVendido[]> {

    const ventas = await this.filtrarVentas(periodo);

    const agrupados = new Map<
      number,
      ReporteProductoVendido
    >();

    for (const venta of ventas) {

      for (const producto of venta.productos) {

        const registro = agrupados.get(producto.id) || {
          id: producto.id,
          nombre: producto.nombre,
          cantidadVendida: 0,
          ingresos: 0,
        };

        registro.cantidadVendida += producto.cantidad;

        registro.ingresos += producto.subtotal;

        agrupados.set(producto.id, registro);
      }
    }

    return Array.from(agrupados.values())
      .map(producto => ({
        ...producto,
        ingresos: this.dinero(producto.ingresos),
      }))
      .sort(
        (a, b) =>
          b.cantidadVendida - a.cantidadVendida
          || b.ingresos - a.ingresos
      )
      .slice(0, 5);
  }

  // Reporte del inventario actual
  async inventario(): Promise<ReporteInventario> {

    const productos =
      await this.productosService.listar();

    return {

      resumen: await this.inventarioService.resumen(),

      productos: productos.map(
        (p): ProductoInventario => ({
          id: p.id,
          nombre: p.nombre,
          categoria: p.categoria,
          precio: p.precio,
          stock: p.stock,

          valorStock: this.dinero(
            p.precio * p.stock
          ),

          estado:
            p.stock === 0
              ? 'Agotado'
              : p.stock <= 10
                ? 'Stock bajo'
                : 'Disponible',
        })
      ),

      alertas: productos.filter(
        p => p.stock <= 10
      ),
    };
  }

  // Reporte de movimientos
  async movimientos(
    periodo: string = 'todos'
  ): Promise<ReporteMovimientos> {

    this.validarPeriodo(periodo);

    const movimientos =
      (await this.inventarioService.listarMovimientos())
        .filter(
          m => this.pertenecePeriodo(m.fecha, periodo)
        );

    const entradas = movimientos.filter(
      m => m.tipo === 'Entrada'
    );

    const salidas = movimientos.filter(
      m => m.tipo === 'Salida'
    );

    return {
      periodo,

      totalMovimientos: movimientos.length,

      totalEntradas: entradas.length,

      totalSalidas: salidas.length,

      unidadesEntrada: entradas.reduce(
        (suma, m) => suma + m.cantidad,
        0
      ),

      unidadesSalida: salidas.reduce(
        (suma, m) => suma + m.cantidad,
        0
      ),

      movimientos,
    };
  }
}