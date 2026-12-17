import { APP_GUARD } from '@nestjs/core';

import { JwtAuthGuard } from './auth/jwt-auth.guard.js';

import { RolesGuard } from './auth/roles.guard.js';

import { Module } from '@nestjs/common';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

// Módulos
import { ProductosModule } from './productos/productos.module.js';
import { CategoriasModule } from './categorias/categorias.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { InventarioModule } from './inventario/inventario.module.js';
import { VentasModule } from './ventas/ventas.module.js';
import { ReportesModule } from './reportes/reportes.module.js';
import { AuthModule } from './auth/auth.module.js';

// Entidades
import { CategoriaEntity } from './categorias/categoria.entity.js';
import { ProductoEntity } from './productos/producto.entity.js';
import { UsuarioEntity } from './usuarios/usuario.entity.js';
import { VentaEntity } from './ventas/venta.entity.js';
import { DetalleVentaEntity } from './ventas/detalle-venta.entity.js';
import { MovimientoEntity } from './inventario/movimiento.entity.js';

@Module({
  imports: [

    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({

      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({

        type: 'mysql',

        host: configService.getOrThrow<string>(
          'DB_HOST'
        ),

        port: Number(
          configService.getOrThrow<string>('DB_PORT')
        ),

        username: configService.getOrThrow<string>(
          'DB_USERNAME'
        ),

        password: configService.getOrThrow<string>(
          'DB_PASSWORD'
        ),

        database: configService.getOrThrow<string>(
          'DB_DATABASE'
        ),

        entities: [
          CategoriaEntity,
          ProductoEntity,
          UsuarioEntity,
          VentaEntity,
          DetalleVentaEntity,
          MovimientoEntity,
        ],

        autoLoadEntities: true,

        synchronize: true,

        timezone: 'Z',

        extra: {
          allowPublicKeyRetrieval: true,
        },

      }),
    }),

    ProductosModule,
    CategoriasModule,
    UsuariosModule,
    InventarioModule,
    VentasModule,
    ReportesModule,
    AuthModule,

  ],

  controllers: [AppController],

  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}