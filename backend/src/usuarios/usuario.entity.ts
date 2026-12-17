import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('usuarios')
export class UsuarioEntity {

  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 150 })
  nombre!: string;

  @Column({ length: 150, unique: true })
  correo!: string;

  @Column({ length: 255, select: false })
  password!: string;

  @Column({
    type: 'enum',
    enum: ['Administrador', 'Vendedor'],
    default: 'Vendedor',
  })
  rol!: 'Administrador' | 'Vendedor';

  @Column({
    type: 'enum',
    enum: ['Activo', 'Inactivo'],
    default: 'Activo',
  })
  estado!: 'Activo' | 'Inactivo';
}