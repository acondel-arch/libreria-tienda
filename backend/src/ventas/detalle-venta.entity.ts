import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { VentaEntity } from './venta.entity.js';

import { ProductoEntity } from '../productos/producto.entity.js';

@Entity('detalle_ventas')
export class DetalleVentaEntity {

  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'venta_id', type: 'int' })
  ventaId!: number;

  @ManyToOne(() => VentaEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'venta_id' })
  venta!: VentaEntity;

  @Column({ name: 'producto_id', type: 'int' })
  productoId!: number;

  @ManyToOne(() => ProductoEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'producto_id' })
  producto!: ProductoEntity;

  @Column({ length: 150 })
  nombre!: string;

  @Column({ type: 'int' })
  cantidad!: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (valor: number) => valor,
      from: (valor: string) => Number(valor),
    },
  })
  precio!: number;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: {
      to: (valor: number) => valor,
      from: (valor: string) => Number(valor),
    },
  })
  subtotal!: number;
}