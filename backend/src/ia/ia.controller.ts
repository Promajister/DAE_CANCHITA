import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Roles } from '../comun/decoradores.js';
import { IaService } from './ia.service.js';

export class TextoDto {
  @ApiProperty({ example: 'Hay un cable pelado en el camarin y salen chispas' })
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  texto: string;
}

@ApiTags('IA')
@ApiBearerAuth()
@Controller('ia')
export class IaController {
  constructor(private readonly ia: IaService) {}

  @Post('clasificar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Clasifica una incidencia: categoria, prioridad, confianza y palabras clave' })
  clasificar(@Body() dto: TextoDto) {
    return this.ia.clasificar(dto.texto);
  }

  @Post('interpretar')
  @HttpCode(200)
  @ApiOperation({ summary: 'NLU de reservas: intencion + entidades (recinto, deporte, fecha, hora)' })
  interpretar(@Body() dto: TextoDto) {
    return this.ia.interpretar(dto.texto);
  }

  @Roles('admin')
  @Get('metricas')
  @ApiOperation({ summary: 'Exactitud y matriz de confusion del clasificador sobre el set de prueba' })
  metricas() {
    return this.ia.metricas();
  }
}
