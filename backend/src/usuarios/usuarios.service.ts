import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { hash } from 'bcryptjs';
import { UsuarioEntity } from './usuario.entity.js';
import { evaluarPassword } from './password.util.js';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  password: string;
  rol: 'Administrador' | 'Vendedor';
  estado: 'Activo' | 'Inactivo';
}

export type UsuarioPublico = Omit<Usuario, 'password'>;

@Injectable()
export class UsuariosService {

  constructor(
    @InjectRepository(UsuarioEntity)
    private readonly usuariosRepository:
      Repository<UsuarioEntity>
  ) {}

  // Buscar usuario por correo para el login
  async buscarPorCorreo(
    correo: string
  ): Promise<Usuario | undefined> {

    const usuario = await this.usuariosRepository
      .createQueryBuilder('usuario')
      .addSelect('usuario.password')
      .where('usuario.correo = :correo', {
        correo: correo.trim().toLowerCase(),
      })
      .getOne();

    return usuario ?? undefined;
  }

  // Ocultar contraseña
  private ocultarPassword(
    usuario: UsuarioEntity
  ): UsuarioPublico {

    return {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      estado: usuario.estado,
    };
  }

  // Buscar usuario internamente
  private async buscarInterno(
    id: number
  ): Promise<UsuarioEntity> {

    const usuario =
      await this.usuariosRepository.findOneBy({
        id,
      });

    if (!usuario) {
      throw new NotFoundException(
        'Usuario no encontrado'
      );
    }

    return usuario;
  }

  // Listar usuarios
  async listar(): Promise<UsuarioPublico[]> {

    const usuarios =
      await this.usuariosRepository.find({
        order: {
          id: 'ASC',
        },
      });

    return usuarios.map(
      u => this.ocultarPassword(u)
    );
  }

  // Buscar usuario por ID
  async buscar(id: number): Promise<UsuarioPublico> {

    const usuario = await this.buscarInterno(id);

    return this.ocultarPassword(usuario);
  }

  // Validar datos
  private async validar(
    datos: Omit<Usuario, 'id' | 'password'>,
    id?: number
  ): Promise<void> {

    if (
      typeof datos.nombre !== 'string' ||
      !datos.nombre.trim() ||
      datos.nombre.trim().length > 150
    ) {
      throw new BadRequestException(
        'El nombre no es válido'
      );
    }

    if (
      typeof datos.correo !== 'string' ||
      datos.correo.trim().length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        datos.correo.trim()
      )
    ) {
      throw new BadRequestException(
        'El correo electrónico no es válido'
      );
    }

    if (
      !['Administrador', 'Vendedor']
        .includes(datos.rol)
    ) {
      throw new BadRequestException(
        'El rol no es válido'
      );
    }

    if (
      !['Activo', 'Inactivo']
        .includes(datos.estado)
    ) {
      throw new BadRequestException(
        'El estado no es válido'
      );
    }

    const existe =
      await this.usuariosRepository.findOneBy({
        correo: datos.correo.trim().toLowerCase(),
      });

    if (existe && existe.id !== id) {
      throw new ConflictException(
        'El correo electrónico ya está registrado'
      );
    }
  }

  // Validar contraseña
  private validarPassword(password: string): void {

    if (
      typeof password !== 'string' ||
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      throw new BadRequestException(
        'La contraseña debe tener al menos 8 caracteres y máximo 72 bytes'
      );
    }

    const nivel = evaluarPassword(password);

    if (nivel === 'Débil') {
      throw new BadRequestException(
        'La contraseña es débil. Combina mayúsculas, minúsculas, números o símbolos'
      );
    }
  }

  // Guardar usuario
  private async guardar(
    usuario: UsuarioEntity
  ): Promise<UsuarioPublico> {

    try {

      const guardado =
        await this.usuariosRepository.save(usuario);

      return this.ocultarPassword(guardado);

    } catch (error) {

      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException(
          'El correo electrónico ya está registrado'
        );
      }

      throw error;
    }
  }

  // Registrar usuario
  async crear(
    datos: Omit<Usuario, 'id'>
  ): Promise<UsuarioPublico> {

    if (!datos || typeof datos !== 'object') {
      throw new BadRequestException(
        'Debes enviar los datos del usuario'
      );
    }

    await this.validar(datos);

    this.validarPassword(datos.password);

    const usuario =
      this.usuariosRepository.create({
        nombre: datos.nombre.trim(),
        correo: datos.correo.trim().toLowerCase(),
        password: await hash(datos.password, 10),
        rol: datos.rol,
        estado: datos.estado,
      });

    return this.guardar(usuario);
  }

  // Actualizar usuario
  async actualizar(
    id: number,
    datos: Partial<Omit<Usuario, 'id'>>
  ): Promise<UsuarioPublico> {

    const usuario = await this.buscarInterno(id);

    if (!datos || typeof datos !== 'object') {
      throw new BadRequestException(
        'Debes enviar los datos a actualizar'
      );
    }

    const actualizado = {
      nombre: datos.nombre ?? usuario.nombre,
      correo: datos.correo ?? usuario.correo,
      rol: datos.rol ?? usuario.rol,
      estado: datos.estado ?? usuario.estado,
    };

    await this.validar(actualizado, id);

    usuario.nombre = actualizado.nombre.trim();

    usuario.correo =
      actualizado.correo.trim().toLowerCase();

    usuario.rol = actualizado.rol;

    usuario.estado = actualizado.estado;

    // Cambiar contraseña solamente si se proporciona
    if (
      datos.password !== undefined &&
      datos.password !== ''
    ) {

      this.validarPassword(datos.password);

      usuario.password = await hash(
        datos.password,
        10
      );
    }

    return this.guardar(usuario);
  }

  // Activar o desactivar usuario
  async cambiarEstado(
    id: number
  ): Promise<UsuarioPublico> {

    const usuario = await this.buscarInterno(id);

    usuario.estado =
      usuario.estado === 'Activo'
        ? 'Inactivo'
        : 'Activo';

    return this.guardar(usuario);
  }

  // Eliminar usuario
  // Eliminación lógica de usuario
  async eliminar(
    id: number
  ): Promise<{ mensaje: string }> {

    const usuario = await this.buscarInterno(id);

    usuario.estado = 'Inactivo';

    await this.guardar(usuario);

    return {
      mensaje: 'Usuario eliminado lógicamente',
    };
  }
}