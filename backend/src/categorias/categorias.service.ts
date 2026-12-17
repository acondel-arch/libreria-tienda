import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';

import { CategoriaEntity } from './categoria.entity.js';

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
}

@Injectable()
export class CategoriasService {

  constructor(
    @InjectRepository(CategoriaEntity)
    private readonly categoriasRepository:
      Repository<CategoriaEntity>
  ) {}

  // Listar categorías
  async listar(): Promise<Categoria[]> {

    return this.categoriasRepository.find({
      order: {
        id: 'ASC',
      },
    });
  }

  // Buscar categoría por ID
  async buscar(id: number): Promise<Categoria> {

    const categoria =
      await this.categoriasRepository.findOneBy({
        id,
      });

    if (!categoria) {
      throw new NotFoundException(
        'Categoría no encontrada'
      );
    }

    return categoria;
  }

  // Validar datos
  private async validar(
    datos: Omit<Categoria, 'id'>,
    id?: number
  ): Promise<void> {

    if (
      !datos ||
      typeof datos.nombre !== 'string' ||
      !datos.nombre.trim()
    ) {
      throw new BadRequestException(
        'El nombre de la categoría es obligatorio'
      );
    }

    if (datos.nombre.trim().length > 100) {
      throw new BadRequestException(
        'El nombre no puede superar 100 caracteres'
      );
    }

    if (typeof datos.descripcion !== 'string') {
      throw new BadRequestException(
        'La descripción debe ser un texto'
      );
    }

    const existe =
      await this.categoriasRepository.findOneBy({
        nombre: datos.nombre.trim(),
      });

    if (existe && existe.id !== id) {
      throw new ConflictException(
        'Ya existe una categoría con ese nombre'
      );
    }
  }

  // Guardar categoría
  private async guardar(
    categoria: CategoriaEntity
  ): Promise<Categoria> {

    try {

      return await this.categoriasRepository.save(
        categoria
      );

    } catch (error) {

      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException(
          'Ya existe una categoría con ese nombre'
        );
      }

      throw error;
    }
  }

  // Crear categoría
  async crear(
    datos: Omit<Categoria, 'id'>
  ): Promise<Categoria> {

    await this.validar(datos);

    const categoria =
      this.categoriasRepository.create({

        nombre: datos.nombre.trim(),

        descripcion: datos.descripcion.trim(),

      });

    return this.guardar(categoria);
  }

  // Actualizar categoría
  async actualizar(
    id: number,
    datos: Partial<Omit<Categoria, 'id'>>
  ): Promise<Categoria> {

    const categoria = await this.buscar(id);

    if (!datos || typeof datos !== 'object') {
      throw new BadRequestException(
        'Debes enviar los datos a actualizar'
      );
    }

    const actualizada = {

      id: categoria.id,

      nombre: datos.nombre === undefined
        ? categoria.nombre
        : datos.nombre,

      descripcion: datos.descripcion === undefined
        ? categoria.descripcion
        : datos.descripcion,
    };

    await this.validar(actualizada, id);

    const entidad =
      this.categoriasRepository.create({

        id,

        nombre: actualizada.nombre.trim(),

        descripcion:
          actualizada.descripcion.trim(),

      });

    return this.guardar(entidad);
  }

  // Eliminar categoría
  async eliminar(
    id: number
  ): Promise<{ mensaje: string }> {

    await this.buscar(id);

    try {

      await this.categoriasRepository.delete(id);

    } catch (error) {

      if (
        error instanceof QueryFailedError &&
        error.driverError?.code ===
          'ER_ROW_IS_REFERENCED_2'
      ) {
        throw new ConflictException(
          'No se puede eliminar una categoría que tiene productos asociados'
        );
      }

      throw error;
    }

    return {
      mensaje: 'Categoría eliminada correctamente',
    };
  }
}