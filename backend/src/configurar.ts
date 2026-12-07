import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Configuracion comun de la app: la usan main.ts y las pruebas e2e. */
export function configurar(app: INestApplication, { swagger = false } = {}) {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableCors({ origin: (process.env.CORS_ORIGIN ?? 'http://localhost:4200').split(',') });
  if (swagger) {
    const doc = new DocumentBuilder()
      .setTitle('DAE Canchita API')
      .setDescription(
        'Backend del sistema de reservas de recintos deportivos UTA: autenticacion JWT, reservas, talleres, incidencias clasificadas con IA, eventos y metricas.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
  }
  return app;
}
