import { NestFactory } from '@nestjs/core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { AppModule } from './app.module.js';
import { configurar } from './configurar.js';

async function bootstrap() {
  const ruta = process.env.DB_PATH ?? 'data/dae-canchita.sqlite';
  if (ruta && ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });

  const app = configurar(await NestFactory.create(AppModule), { swagger: true });
  const puerto = Number(process.env.PORT ?? 3000);
  await app.listen(puerto);
  console.log(`API lista en http://localhost:${puerto}/api  -  Swagger: http://localhost:${puerto}/api/docs`);
}

await bootstrap();
