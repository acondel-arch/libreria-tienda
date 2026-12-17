import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('recuperaciones_password')
export class RecuperacionEntity {

  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  usuarioId!: number;

  @Column({ length: 64, unique: true })
  tokenHash!: string;

  @Column({ type: 'datetime' })
  expira!: Date;

  @Column({ default: false })
  utilizado!: boolean;
}