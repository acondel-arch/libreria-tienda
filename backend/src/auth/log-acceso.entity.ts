import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('log_accesos')
export class LogAccesoEntity {

  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  usuarioId!: number;

  @Column({ length: 150 })
  usuario!: string;

  @Column({ length: 150 })
  correo!: string;

  @Column({ length: 100 })
  ip!: string;

  @Column({
    type: 'enum',
    enum: ['Ingreso', 'Salida'],
  })
  evento!: 'Ingreso' | 'Salida';

  @Column({ length: 255 })
  browser!: string;

  @CreateDateColumn({ type: 'datetime' })
  fechaHora!: Date;
}