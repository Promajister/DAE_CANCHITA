import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Recinto } from '../entidades.js';
import { IaController } from './ia.controller.js';
import { IaService } from './ia.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Recinto])],
  controllers: [IaController],
  providers: [IaService],
  exports: [IaService],
})
export class IaModule {}
