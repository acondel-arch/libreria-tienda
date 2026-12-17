import { Module } from '@nestjs/common';

import { ReportesController } from './reportes.controller.js';
import { ReportesService } from './reportes.service.js';

import { ProductosModule } from '../productos/productos.module.js';
import { VentasModule } from '../ventas/ventas.module.js';
import { InventarioModule } from '../inventario/inventario.module.js';

@Module({
  imports: [
    ProductosModule,
    VentasModule,
    InventarioModule,
  ],
  controllers: [ReportesController],
  providers: [ReportesService],
  exports: [ReportesService],
})
export class ReportesModule {}