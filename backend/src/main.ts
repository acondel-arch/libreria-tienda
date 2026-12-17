import { NestFactory } from '@nestjs/core';
import {
  SwaggerModule,
  DocumentBuilder,
} from '@nestjs/swagger';

import { AppModule } from './app.module.js';

async function bootstrap() {

  const app = await NestFactory.create(AppModule);

  // Permitir la conexión con React
  app.enableCors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Configuración de Swagger
  const config = new DocumentBuilder()

    .setTitle('API - Librería & Tienda')

    .setDescription(
      'Documentación de la API REST del Sistema Web ' +
      'para la Gestión de una Librería y Tienda. ' +
      'Desarrollado con NestJS, React y MySQL.'
    )

    .setVersion('1.0')

    .addBearerAuth()

    .build();

  // Generar documentación
  const documento = SwaggerModule.createDocument(
    app,
    config
  );

  // Ruta de Swagger
  SwaggerModule.setup('api', app, documento, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  await app.listen(3000);

  console.log(
    'Backend: http://localhost:3000'
  );

  console.log(
    'Swagger: http://localhost:3000/api'
  );
}

bootstrap();