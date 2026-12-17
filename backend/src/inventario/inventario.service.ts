import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  DataSource,
  EntityManager,
} from 'typeorm';

import { ProductosService } from '../productos/productos.service.js';
import type { Producto } from '../productos/productos.service.js';

import { ProductoEntity } from '../productos/producto.entity.js';
import { MovimientoEntity } from './movimiento.entity.js';

export interface Movimiento {
  id: number;
  idProducto: number;
  fecha: string;
  producto: string;
  tipo: 'Entrada' | 'Salida';
  cantidad: number;
  motivo: string;
  stockAnterior: number;
  stockNuevo: number;
}

export interface DatosMovimiento {
  idProducto: number;
  tipo: 'Entrada' | 'Salida';
  cantidad: number;
  motivo?: string;
}

export interface ResumenInventario {
  totalProductos: number;
  totalUnidades: number;
  stockBajo: number;
  agotados: number;
  totalMovimientos: number;
  valorInventario: number;
}

@Injectable()
export class InventarioService {

  constructor(
    private readonly productosService: ProductosService,

    @InjectRepository(MovimientoEntity)
    private readonly movimientosRepository:
      Repository<MovimientoEntity>,

    private readonly dataSource: DataSource,
  ) {}

  private convertir(
    movimiento: MovimientoEntity
  ): Movimiento {

    return {
      id: movimiento.id,
      idProducto: movimiento.productoId,
      fecha: movimiento.fecha.toISOString(),
      producto: movimiento.producto.nombre,
      tipo: movimiento.tipo,
      cantidad: movimiento.cantidad,
      motivo: movimiento.motivo,
      stockAnterior: movimiento.stockAnterior,
      stockNuevo: movimiento.stockNuevo,
    };
  }

  async listarInventario(): Promise<Producto[]> {
    return this.productosService.listar();
  }

  async listarMovimientos(): Promise<Movimiento[]> {

    const movimientos =
      await this.movimientosRepository.find({
        relations: {
          producto: true,
        },
        order: {
          id: 'DESC',
        },
      });

    return movimientos.map(m => this.convertir(m));
  }

  async stockBajo(): Promise<Producto[]> {

    const productos = await this.productosService.listar();

    return productos.filter(
      p => p.stock > 0 && p.stock <= 10
    );
  }

  async agotados(): Promise<Producto[]> {

    const productos = await this.productosService.listar();

    return productos.filter(p => p.stock === 0);
  }

  async resumen(): Promise<ResumenInventario> {

    const productos = await this.productosService.listar();

    return {
      totalProductos: productos.length,

      totalUnidades: productos.reduce(
        (suma, p) => suma + p.stock, 0
      ),

      stockBajo: productos.filter(
        p => p.stock > 0 && p.stock <= 10
      ).length,

      agotados: productos.filter(
        p => p.stock === 0
      ).length,

      totalMovimientos:
        await this.movimientosRepository.count(),

      valorInventario: Number(
        productos.reduce(
          (suma, p) => suma + p.precio * p.stock,
          0
        ).toFixed(2)
      ),
    };
  }

  // Registrar movimiento independiente
  async registrarMovimiento(
    datos: DatosMovimiento
  ): Promise<Movimiento> {

    return this.dataSource.transaction(
      manager =>
        this.registrarEnTransaccion(datos, manager)
    );
  }

  // También será utilizado por Ventas
  async registrarEnTransaccion(
    datos: DatosMovimiento,
    manager: EntityManager
  ): Promise<Movimiento> {

    if (!datos || typeof datos !== 'object') {
      throw new BadRequestException(
        'Debes enviar los datos del movimiento'
      );
    }

    if (
      !Number.isInteger(datos.idProducto) ||
      datos.idProducto <= 0
    ) {
      throw new BadRequestException(
        'El ID del producto no es válido'
      );
    }

    if (!['Entrada', 'Salida'].includes(datos.tipo)) {
      throw new BadRequestException(
        'El tipo debe ser Entrada o Salida'
      );
    }

    if (
      !Number.isInteger(datos.cantidad) ||
      datos.cantidad <= 0 ||
      datos.cantidad > 2147483647
    ) {
      throw new BadRequestException(
        'La cantidad debe ser un entero válido mayor a cero'
      );
    }

    if (
      datos.motivo !== undefined &&
      typeof datos.motivo !== 'string'
    ) {
      throw new BadRequestException(
        'El motivo debe ser un texto'
      );
    }

    const producto = await manager.findOne(
      ProductoEntity,
      {
        where: { id: datos.idProducto },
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

    const stockAnterior = producto.stock;

    const stockNuevo =
      datos.tipo === 'Entrada'
        ? stockAnterior + datos.cantidad
        : stockAnterior - datos.cantidad;

    if (stockNuevo < 0) {
      throw new BadRequestException(
        'No existe suficiente stock'
      );
    }

    if (stockNuevo > 2147483647) {
      throw new BadRequestException(
        'El stock supera el límite permitido'
      );
    }

    await manager.update(
      ProductoEntity,
      producto.id,
      { stock: stockNuevo }
    );

    const movimiento = manager.create(
      MovimientoEntity,
      {
        productoId: producto.id,
        producto,
        tipo: datos.tipo,
        cantidad: datos.cantidad,
        motivo: datos.motivo?.trim() || 'Sin observación',
        stockAnterior,
        stockNuevo,
      }
    );

    const guardado = await manager.save(movimiento);

    return this.convertir(guardado);
  }
}