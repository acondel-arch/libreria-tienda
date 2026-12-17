import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import { InventarioService } from '../inventario/inventario.service.js';

import { VentaEntity } from './venta.entity.js';
import { DetalleVentaEntity } from './detalle-venta.entity.js';
import { ProductoEntity } from '../productos/producto.entity.js';
import { UsuarioEntity } from '../usuarios/usuario.entity.js';

export interface DetalleVenta {
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
  subtotal: number;
}

export interface Venta {
  id: number;
  fecha: string;
  cliente: string;
  metodoPago: 'Efectivo' | 'QR' | 'Transferencia';
  productos: DetalleVenta[];
  total: number;
  usuarioId: number;
}

export interface DatosVenta {
  cliente?: string;
  usuarioId: number;
  metodoPago: 'Efectivo' | 'QR' | 'Transferencia';
  productos: {
    idProducto: number;
    cantidad: number;
  }[];
}

export interface ResumenVentas {
  totalVentas: number;
  ingresosTotales: number;
  totalProductosVendidos: number;
  ventasEfectivo: number;
  ventasQR: number;
  ventasTransferencia: number;
}

@Injectable()
export class VentasService {

  constructor(
    private readonly dataSource: DataSource,
    private readonly inventarioService: InventarioService,
  ) {}

  private convertir(
    venta: VentaEntity,
    detalles: DetalleVentaEntity[]
  ): Venta {

    return {
      id: venta.id,
      fecha: venta.fecha.toISOString(),
      cliente: venta.cliente,
      metodoPago: venta.metodoPago,
      usuarioId: venta.usuarioId,
      total: Number(venta.total),

      productos: detalles.map(d => ({
        id: d.productoId,
        nombre: d.nombre,
        precio: Number(d.precio),
        cantidad: d.cantidad,
        subtotal: Number(d.subtotal),
      })),
    };
  }

  // Listar ventas
  async listar(): Promise<Venta[]> {

    const ventas = await this.dataSource
      .getRepository(VentaEntity)
      .find({
        order: { id: 'DESC' },
      });

    const detalles = await this.dataSource
      .getRepository(DetalleVentaEntity)
      .find({
        order: { id: 'ASC' },
      });

    return ventas.map(venta =>
      this.convertir(
        venta,
        detalles.filter(d => d.ventaId === venta.id)
      )
    );
  }

  // Buscar venta
  async buscar(id: number): Promise<Venta> {

    const venta = await this.dataSource
      .getRepository(VentaEntity)
      .findOneBy({ id });

    if (!venta) {
      throw new NotFoundException(
        'Venta no encontrada'
      );
    }

    const detalles = await this.dataSource
      .getRepository(DetalleVentaEntity)
      .findBy({
        ventaId: id,
      });

    return this.convertir(venta, detalles);
  }

  // Registrar venta
  async registrar(datos: DatosVenta): Promise<Venta> {

    if (!datos || typeof datos !== 'object') {
      throw new BadRequestException(
        'Debes enviar los datos de la venta'
      );
    }

    if (
      datos.cliente !== undefined &&
      (
        typeof datos.cliente !== 'string' ||
        datos.cliente.trim().length > 150
      )
    ) {
      throw new BadRequestException(
        'El nombre del cliente no es válido'
      );
    }

    if (
      !Number.isInteger(datos.usuarioId) ||
      datos.usuarioId <= 0
    ) {
      throw new BadRequestException(
        'El usuario de la venta no es válido'
      );
    }

    if (
      !['Efectivo', 'QR', 'Transferencia']
        .includes(datos.metodoPago)
    ) {
      throw new BadRequestException(
        'El método de pago no es válido'
      );
    }

    if (
      !Array.isArray(datos.productos) ||
      datos.productos.length === 0
    ) {
      throw new BadRequestException(
        'Debes agregar al menos un producto'
      );
    }

    const cantidades = new Map<number, number>();

    for (const item of datos.productos) {

      if (
        !item ||
        !Number.isInteger(item.idProducto) ||
        item.idProducto <= 0 ||
        !Number.isInteger(item.cantidad) ||
        item.cantidad <= 0
      ) {
        throw new BadRequestException(
          'Producto o cantidad no válida'
        );
      }

      const cantidad =
        (cantidades.get(item.idProducto) || 0) +
        item.cantidad;

      if (cantidad > 2147483647) {
        throw new BadRequestException(
          'Cantidad demasiado grande'
        );
      }

      cantidades.set(item.idProducto, cantidad);
    }

    // Iniciar transacción
    return this.dataSource.transaction(
      async manager => {

        const usuario = await manager.findOneBy(
          UsuarioEntity,
          {
            id: datos.usuarioId,
            estado: 'Activo',
          }
        );

        if (!usuario) {
          throw new BadRequestException(
            'El usuario no existe o está inactivo'
          );
        }

        const detalles: DetalleVenta[] = [];

        let totalCentavos = 0;

        const items = [...cantidades.entries()]
          .sort((a, b) => a[0] - b[0]);

        // Verificar productos y bloquear stock
        for (const [idProducto, cantidad] of items) {

          const producto = await manager.findOne(
            ProductoEntity,
            {
              where: { id: idProducto },
              lock: {
                mode: 'pessimistic_write',
              },
            }
          );

          if (!producto) {
            throw new NotFoundException(
              'Producto no encontrado'
            );
          }

          if (cantidad > producto.stock) {
            throw new BadRequestException(
              `Stock insuficiente para ${producto.nombre}`
            );
          }

          const precioCentavos =
            Math.round(Number(producto.precio) * 100);

          const subtotalCentavos =
            precioCentavos * cantidad;

          totalCentavos += subtotalCentavos;

          if (
            !Number.isSafeInteger(totalCentavos) ||
            totalCentavos > 999999999999
          ) {
            throw new BadRequestException(
              'El total supera el límite permitido'
            );
          }

          detalles.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: precioCentavos / 100,
            cantidad,
            subtotal: subtotalCentavos / 100,
          });
        }

        // Guardar cabecera de venta
        const venta = await manager.save(
          manager.create(VentaEntity, {
            cliente:
              datos.cliente?.trim() ||
              'Consumidor final',

            metodoPago: datos.metodoPago,
            usuarioId: datos.usuarioId,
            total: totalCentavos / 100,
          })
        );

        const detallesGuardados: DetalleVentaEntity[] = [];

        for (const detalle of detalles) {

          // Guardar detalle
          const registro = await manager.save(
            manager.create(DetalleVentaEntity, {
              ventaId: venta.id,
              productoId: detalle.id,
              nombre: detalle.nombre,
              precio: detalle.precio,
              cantidad: detalle.cantidad,
              subtotal: detalle.subtotal,
            })
          );

          detallesGuardados.push(registro);

          // Descontar stock y guardar movimiento
          await this.inventarioService
            .registrarEnTransaccion(
              {
                idProducto: detalle.id,
                tipo: 'Salida',
                cantidad: detalle.cantidad,
                motivo: `Venta N.º ${venta.id}`,
              },
              manager
            );
        }

        return this.convertir(
          venta,
          detallesGuardados
        );
      }
    );
  }

  // Resumen de ventas
  async resumen(): Promise<ResumenVentas> {

    const ventas = await this.listar();

    const ingresosCentavos = ventas.reduce(
      (suma, v) =>
        suma + Math.round(v.total * 100),
      0
    );

    return {
      totalVentas: ventas.length,

      ingresosTotales: ingresosCentavos / 100,

      totalProductosVendidos: ventas.reduce(
        (suma, v) =>
          suma + v.productos.reduce(
            (cantidad, p) => cantidad + p.cantidad,
            0
          ),
        0
      ),

      ventasEfectivo: ventas.filter(
        v => v.metodoPago === 'Efectivo'
      ).length,

      ventasQR: ventas.filter(
        v => v.metodoPago === 'QR'
      ).length,

      ventasTransferencia: ventas.filter(
        v => v.metodoPago === 'Transferencia'
      ).length,
    };
  }
}