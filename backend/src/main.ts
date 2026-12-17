import { NestFactory } from '@nestjs/core';
import {
  SwaggerModule,
  DocumentBuilder,
} from '@nestjs/swagger';

import { AppModule } from './app.module.js';

async function bootstrap() {

  const app = await NestFactory.create(AppModule);

  // Permitir conexiones locales y desde Render
  app.enableCors({
    origin: [
      'http://localhost:5173',
      'https://libreria-tienda.onrender.com',
    ],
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

  // Puerto local y de producción
  const port = Number(process.env.PORT || 3000);

  await app.listen(port, '0.0.0.0');

  console.log(`Backend ejecutándose en el puerto ${port}`);

  console.log(`Swagger disponible en /api`);
}

bootstrap();