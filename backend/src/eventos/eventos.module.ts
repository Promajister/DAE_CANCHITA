import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags, PartialType } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { Roles, UsuarioActual } from '../comun/decoradores.js';
import { hoy, iso } from '../comun/fechas.js';
import { DEPORTES, type Deporte, type UsuarioToken } from '../comun/tipos.js';
import { Evento, InteresEvento } from '../entidades.js';

export class CrearEventoDto {
  @ApiProperty({ example: 'Campeonato Intercarreras' }) @IsString() @MinLength(3) @MaxLength(80) titulo: string;
  @ApiProperty({ example: '2026-12-20' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) fecha: string;
  @ApiProperty({ enum: DEPORTES }) @IsIn(DEPORTES) deporte: Deporte;
  @ApiProperty({ example: 'Cancha Futbol 11v11' }) @IsString() @MinLength(3) lugar: string;
  @ApiProperty() @IsString() @MinLength(5) @MaxLength(400) descripcion: string;
  @ApiPropertyOptional() @IsOptional() @IsString() img?: string;
}
export class ActualizarEventoDto extends PartialType(CrearEventoDto) {}

@Injectable()
export class EventosService {
  constructor(
    @InjectRepository(Evento) private readonly eventos: Repository<Evento>,
    @InjectRepository(InteresEvento) private readonly intereses: Repository<InteresEvento>,
  ) {}

  /** Proximos eventos con el conteo de interesados y si el usuario marco interes. */
  async listar(usuarioId: number, incluirPasados = false) {
    const [eventos, intereses] = await Promise.all([this.eventos.find({ order: { fecha: 'ASC' } }), this.intereses.find()]);
    const desde = iso(hoy());
    return eventos
      .filter((e) => incluirPasados || e.fecha >= desde)
      .map((e) => {
        const del = intereses.filter((i) => i.eventoId === e.id);
        return { ...e, interesados: del.length, meInteresa: del.some((i) => i.usuarioId === usuarioId) };
      });
  }

  async obtener(id: number) {
    const e = await this.eventos.findOneBy({ id });
    if (!e) throw new NotFoundException(`No existe el evento ${id}`);
    return e;
  }

  crear(dto: CrearEventoDto) {
    return this.eventos.save(this.eventos.create({ ...dto, img: dto.img ?? '' }));
  }

  async actualizar(id: number, dto: ActualizarEventoDto) {
    const e = await this.obtener(id);
    return this.eventos.save(Object.assign(e, dto));
  }

  async eliminar(id: number) {
    const e = await this.obtener(id);
    await this.intereses.delete({ eventoId: id });
    await this.eventos.remove(e);
  }

  /** Marca o desmarca "me interesa". */
  async alternarInteres(eventoId: number, usuarioId: number) {
    await this.obtener(eventoId);
    const previo = await this.intereses.findOneBy({ eventoId, usuarioId });
    if (previo) await this.intereses.remove(previo);
    else await this.intereses.save(this.intereses.create({ eventoId, usuarioId }));
    return { eventoId, meInteresa: !previo, interesados: await this.intereses.countBy({ eventoId }) };
  }
}

@ApiTags('Eventos')
@ApiBearerAuth()
@Controller('eventos')
export class EventosController {
  constructor(private readonly servicio: EventosService) {}

  @Get()
  @ApiOperation({ summary: 'Proximos eventos deportivos (admin ve tambien los pasados)' })
  listar(@UsuarioActual() u: UsuarioToken) {
    return this.servicio.listar(u.sub, u.rol === 'admin');
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.obtener(id);
  }

  @Roles('admin')
  @Post()
  crear(@Body() dto: CrearEventoDto) {
    return this.servicio.crear(dto);
  }

  @Roles('admin')
  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarEventoDto) {
    return this.servicio.actualizar(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  @HttpCode(204)
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.eliminar(id);
  }

  @Roles('estudiante')
  @Post(':id/interes')
  @HttpCode(200)
  @ApiOperation({ summary: 'Marca o desmarca "me interesa"' })
  interes(@UsuarioActual() u: UsuarioToken, @Param('id', ParseIntPipe) id: number) {
    return this.servicio.alternarInteres(id, u.sub);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Evento, InteresEvento])],
  controllers: [EventosController],
  providers: [EventosService],
})
export class EventosModule {}
