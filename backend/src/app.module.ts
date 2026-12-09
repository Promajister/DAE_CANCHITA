import { Controller, Get, HttpCode, Module, Post } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { AvisosModule } from './avisos/avisos.module.js';
import { Publico } from './comun/decoradores.js';
import { ENTIDADES } from './entidades.js';
import { EventosModule } from './eventos/eventos.module.js';
import { IaModule } from './ia/ia.module.js';
import { IncidenciasModule } from './incidencias/incidencias.module.js';
import { MetricasModule } from './metricas/metricas.module.js';
import { RecintosModule } from './recintos/recintos.module.js';
import { ReservasModule } from './reservas/reservas.module.js';
import { SeedService } from './seed/seed.service.js';
import { TalleresModule } from './talleres/talleres.module.js';

@ApiTags('Salud')
@Controller('salud')
export class SaludController {
  @Publico()
  @Get()
  estado() {
    return { estado: 'ok', servicio: 'DAE Canchita API', hora: new Date().toISOString() };
  }
}

/**
 * Solo existe cuando la API corre con E2E=true (pruebas end-to-end de Playwright):
 * deja la base de datos en su estado inicial antes de cada prueba.
 */
@ApiTags('Pruebas')
@Controller('pruebas')
export class PruebasController {
  constructor(private readonly seed: SeedService) {}

  @Publico()
  @Post('reiniciar')
  @HttpCode(204)
  async reiniciar() {
    await this.seed.reiniciar();
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // SQLite compilado a WebAssembly (sql.js): no requiere instalar un servidor de BD.
    // DB_PATH=':memory:' → base en memoria (la usan las pruebas e2e).
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const ruta = config.get<string>('DB_PATH', 'data/dae-canchita.sqlite');
        const enMemoria = !ruta || ruta === ':memory:';
        return {
          type: 'sqljs' as const,
          ...(enMemoria ? {} : { location: ruta, autoSave: true }),
          entities: ENTIDADES,
          synchronize: true,
        };
      },
    }),
    AuthModule,
    RecintosModule,
    ReservasModule,
    TalleresModule,
    IncidenciasModule,
    EventosModule,
    MetricasModule,
    IaModule,
    AvisosModule,
  ],
  controllers: [SaludController, ...(process.env['E2E'] === 'true' ? [PruebasController] : [])],
  providers: [SeedService],
})
export class AppModule {}
