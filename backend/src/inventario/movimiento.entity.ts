import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { ProductoEntity } from '../productos/producto.entity.js';

@Entity('movimientos_inventario')
export class MovimientoEntity {

  @PrimaryGeneratedColumn()
  id!: number;

  @CreateDateColumn({ type: 'datetime' })
  fecha!: Date;

  @Column({ name: 'producto_id', type: 'int' })
  productoId!: number;

  @ManyToOne(() => ProductoEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'producto_id' })
  producto!: ProductoEntity;

  @Column({
    type: 'enum',
    enum: ['Entrada', 'Salida'],
  })
  tipo!: 'Entrada' | 'Salida';

  @Column({ type: 'int' })
  cantidad!: number;

  @Column({
    type: 'text',
  })
  motivo!: string;

  @Column({
    name: 'stock_anterior',
    type: 'int',
  })
  stockAnterior!: number;

  @Column({
    name: 'stock_nuevo',
    type: 'int',
  })
  stockNuevo!: number;
}