import {
  Entity,
  PrimaryColumn,
  Column,
} from 'typeorm';

@Entity('intentos_login')
export class IntentoLoginEntity {

  @PrimaryColumn({ length: 150 })
  correo!: string;

  @Column({ type: 'int', default: 0 })
  intentos!: number;

  @Column({
    type: 'datetime',
    nullable: true,
  })
  bloqueadoHasta!: Date | null;
}