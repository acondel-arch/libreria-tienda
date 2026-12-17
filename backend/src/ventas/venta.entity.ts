import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { UsuarioEntity } from '../usuarios/usuario.entity.js';

@Entity('ventas')
export class VentaEntity {

  @PrimaryGeneratedColumn()
  id!: number;

  @CreateDateColumn({ type: 'datetime' })
  fecha!: Date;

  @Column({
    length: 150,
    default: 'Consumidor final',
  })
  cliente!: string;

  @Column({
    name: 'metodo_pago',
    type: 'enum',
    enum: ['Efectivo', 'QR', 'Transferencia'],
  })
  metodoPago!: 'Efectivo' | 'QR' | 'Transferencia';

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: {
      to: (valor: number) => valor,
      from: (valor: string) => Number(valor),
    },
  })
  total!: number;

  @Column({ name: 'usuario_id', type: 'int' })
  usuarioId!: number;

  @ManyToOne(() => UsuarioEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'usuario_id' })
  usuario!: UsuarioEntity;
}