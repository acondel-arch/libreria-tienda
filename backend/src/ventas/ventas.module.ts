import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { VentasController } from './ventas.controller.js';
import { VentasService } from './ventas.service.js';

import { InventarioModule } from '../inventario/inventario.module.js';

import { VentaEntity } from './venta.entity.js';
import { DetalleVentaEntity } from './detalle-venta.entity.js';
import { ProductoEntity } from '../productos/producto.entity.js';
import { UsuarioEntity } from '../usuarios/usuario.entity.js';

@Module({
  imports: [
    InventarioModule,
    TypeOrmModule.forFeature([
      VentaEntity,
      DetalleVentaEntity,
      ProductoEntity,
      UsuarioEntity,
    ]),
  ],
  controllers: [VentasController],
  providers: [VentasService],
  exports: [VentasService],
})
export class VentasModule {}