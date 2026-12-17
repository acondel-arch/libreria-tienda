import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ProductosController } from './productos.controller.js';
import { ProductosService } from './productos.service.js';
import { ProductoEntity } from './producto.entity.js';
import { CategoriaEntity } from '../categorias/categoria.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductoEntity,
      CategoriaEntity,
    ]),
  ],
  controllers: [ProductosController],
  providers: [ProductosService],
  exports: [ProductosService],
})
export class ProductosModule {}