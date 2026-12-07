import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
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
  ],
  controllers: [SaludController],
  providers: [SeedService],
})
export class AppModule {}
