import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Inscripcion, Seccion, Taller } from '../entidades.js';
import { TalleresController } from './talleres.controller.js';
import { TalleresService } from './talleres.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Taller, Seccion, Inscripcion])],
  controllers: [TalleresController],
  providers: [TalleresService],
})
export class TalleresModule {}
