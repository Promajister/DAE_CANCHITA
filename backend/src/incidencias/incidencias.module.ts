import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Incidencia, Recinto } from '../entidades.js';
import { IaModule } from '../ia/ia.module.js';
import { IncidenciasController } from './incidencias.controller.js';
import { IncidenciasService } from './incidencias.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Incidencia, Recinto]), IaModule],
  controllers: [IncidenciasController],
  providers: [IncidenciasService],
})
export class IncidenciasModule {}
