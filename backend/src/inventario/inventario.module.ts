import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { InventarioController } from './inventario.controller.js';
import { InventarioService } from './inventario.service.js';

import { ProductosModule } from '../productos/productos.module.js';
import { ProductoEntity } from '../productos/producto.entity.js';
import { MovimientoEntity } from './movimiento.entity.js';

@Module({
  imports: [
    ProductosModule,
    TypeOrmModule.forFeature([
      ProductoEntity,
      MovimientoEntity,
    ]),
  ],
  controllers: [InventarioController],
  providers: [InventarioService],
  exports: [InventarioService],
})
export class InventarioModule {}