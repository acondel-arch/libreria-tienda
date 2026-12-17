import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { CategoriaEntity } from '../categorias/categoria.entity.js';

@Entity('productos')
export class ProductoEntity {

  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 150 })
  nombre!: string;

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

  @Column({ type: 'int', default: 0 })
  stock!: number;

  @Column({ name: 'categoria_id', type: 'int' })
  categoriaId!: number;

  @ManyToOne(() => CategoriaEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'categoria_id' })
  categoria!: CategoriaEntity;
}