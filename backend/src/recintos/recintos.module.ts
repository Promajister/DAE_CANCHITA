import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bloqueo, Recinto } from '../entidades.js';
import { RecintosController } from './recintos.controller.js';
import { RecintosService } from './recintos.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Recinto, Bloqueo])],
  controllers: [RecintosController],
  providers: [RecintosService],
  exports: [RecintosService],
})
export class RecintosModule {}
