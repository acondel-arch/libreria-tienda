import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';

import { ProductoEntity } from './producto.entity.js';
import { CategoriaEntity } from '../categorias/categoria.entity.js';

export interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
  stock: number;
}

@Injectable()
export class ProductosService {

  constructor(
    @InjectRepository(ProductoEntity)
    private readonly productosRepository:
      Repository<ProductoEntity>,

    @InjectRepository(CategoriaEntity)
    private readonly categoriasRepository:
      Repository<CategoriaEntity>,
  ) {}

  private convertir(producto: ProductoEntity): Producto {
    return {
      id: producto.id,
      nombre: producto.nombre,
      categoria: producto.categoria.nombre,
      precio: Number(producto.precio),
      stock: producto.stock,
    };
  }

  // Listar productos
  async listar(): Promise<Producto[]> {

    const productos = await this.productosRepository.find({
      relations: {
        categoria: true,
      },
      order: {
        id: 'ASC',
      },
    });

    return productos.map(p => this.convertir(p));
  }

  // Buscar producto
  async buscar(id: number): Promise<Producto> {

    const producto = await this.productosRepository.findOne({
      where: { id },
      relations: {
        categoria: true,
      },
    });

    if (!producto) {
      throw new NotFoundException(
        'Producto no encontrado'
      );
    }

    return this.convertir(producto);
  }

  // Validar datos
  private validar(datos: Omit<Producto, 'id'>): void {

    if (
      !datos ||
      typeof datos.nombre !== 'string' ||
      !datos.nombre.trim() ||
      typeof datos.categoria !== 'string' ||
      !datos.categoria.trim()
    ) {
      throw new BadRequestException(
        'El nombre y la categoría son obligatorios'
      );
    }

    if (datos.nombre.trim().length > 150) {
      throw new BadRequestException(
        'El nombre es demasiado largo'
      );
    }

    if (
      typeof datos.precio !== 'number' ||
      !Number.isFinite(datos.precio) ||
      datos.precio <= 0 ||
      datos.precio > 99999999.99 ||
      Math.abs(
        datos.precio * 100 -
        Math.round(datos.precio * 100)
      ) > 0.00001
    ) {
      throw new BadRequestException(
        'El precio debe ser válido y tener hasta dos decimales'
      );
    }

    if (
      !Number.isInteger(datos.stock) ||
      datos.stock < 0 ||
      datos.stock > 2147483647
    ) {
      throw new BadRequestException(
        'El stock debe ser un entero válido mayor o igual a cero'
      );
    }
  }

  // Buscar categoría por nombre
  private async buscarCategoria(
    nombre: string
  ): Promise<CategoriaEntity> {

    const categoria =
      await this.categoriasRepository.findOneBy({
        nombre: nombre.trim(),
      });

    if (!categoria) {
      throw new BadRequestException(
        'La categoría seleccionada no existe'
      );
    }

    return categoria;
  }

  // Crear producto
  async crear(
    datos: Omit<Producto, 'id'>
  ): Promise<Producto> {

    this.validar(datos);

    const categoria = await this.buscarCategoria(
      datos.categoria
    );

    const producto = this.productosRepository.create({
      nombre: datos.nombre.trim(),
      precio: datos.precio,
      stock: datos.stock,
      categoriaId: categoria.id,
      categoria,
    });

    const guardado =
      await this.productosRepository.save(producto);

    return this.convertir(guardado);
  }

  // Actualizar producto
  async actualizar(
    id: number,
    datos: Partial<Omit<Producto, 'id'>>
  ): Promise<Producto> {

    if (!datos || typeof datos !== 'object') {
      throw new BadRequestException(
        'Debes enviar los datos del producto'
      );
    }

    const producto = await this.buscar(id);

    const actualizado = {
      nombre: datos.nombre ?? producto.nombre,
      categoria: datos.categoria ?? producto.categoria,
      precio: datos.precio ?? producto.precio,
      stock: datos.stock ?? producto.stock,
    };

    this.validar(actualizado);

    const categoria = await this.buscarCategoria(
      actualizado.categoria
    );

    await this.productosRepository.update(id, {
      ...(datos.nombre !== undefined
        ? { nombre: actualizado.nombre.trim() }
        : {}),
      ...(datos.precio !== undefined
        ? { precio: actualizado.precio }
        : {}),
      ...(datos.stock !== undefined
        ? { stock: actualizado.stock }
        : {}),
      ...(datos.categoria !== undefined
        ? { categoriaId: categoria.id }
        : {}),
    });

    return this.buscar(id);
  }

  // Eliminar producto
  async eliminar(
    id: number
  ): Promise<{ mensaje: string }> {

    await this.buscar(id);

    try {

      await this.productosRepository.delete(id);

    } catch (error) {

      if (
        error instanceof QueryFailedError &&
        error.driverError?.code ===
          'ER_ROW_IS_REFERENCED_2'
      ) {
        throw new ConflictException(
          'No se puede eliminar un producto con historial de ventas o inventario'
        );
      }

      throw error;
    }

    return {
      mensaje: 'Producto eliminado correctamente',
    };
  }
}