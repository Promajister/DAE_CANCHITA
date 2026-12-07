import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Roles } from '../comun/decoradores.js';
import { HORAS, desdeIso, hoy, iso, lunesDe, sumarDias } from '../comun/fechas.js';
import { Incidencia, Recinto, Reserva } from '../entidades.js';

const DIAS = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];

@Injectable()
export class MetricasService {
  constructor(
    @InjectRepository(Reserva) private readonly reservas: Repository<Reserva>,
    @InjectRepository(Recinto) private readonly recintos: Repository<Recinto>,
    @InjectRepository(Incidencia) private readonly incidencias: Repository<Incidencia>,
  ) {}

  /** Indicadores del panel admin calculados a partir de los datos reales. */
  async resumen() {
    const [reservas, recintos, incidencias] = await Promise.all([this.reservas.find(), this.recintos.find(), this.incidencias.find()]);
    const hoyIso = iso(hoy());
    const lunes = lunesDe(hoy());
    const semana = new Set(Array.from({ length: 7 }, (_, i) => iso(sumarDias(lunes, i))));
    const ocupan = reservas.filter((r) => r.estado !== 'Cancelada');
    const deSemana = ocupan.filter((r) => semana.has(r.fecha));
    const disponibles = recintos.filter((r) => r.estado === 'Disponible');
    const capacidadSemana = disponibles.length * HORAS.length * 7;

    const porEstado = Object.fromEntries(
      (['Pendiente', 'Confirmada', 'Cancelada', 'Finalizada'] as const).map((e) => [e, reservas.filter((r) => r.estado === e).length]),
    );

    const porRecinto = recintos.map((rec) => {
      const propias = ocupan.filter((r) => r.recintoId === rec.id);
      const sem = deSemana.filter((r) => r.recintoId === rec.id).length;
      return {
        recintoId: rec.id,
        nombre: rec.nombre,
        estado: rec.estado,
        reservas: propias.length,
        usoSemana: rec.estado === 'Disponible' ? Math.round((sem / (HORAS.length * 7)) * 100) : 0,
      };
    });

    const porDia = DIAS.map((dia, i) => ({ dia, reservas: deSemana.filter((r) => (desdeIso(r.fecha).getDay() + 6) % 7 === i).length }));

    const horaPico = HORAS.map((h) => ({ hora: h, reservas: ocupan.filter((r) => r.hora === h).length })).sort((a, b) => b.reservas - a.reservas)[0];

    const abiertas = incidencias.filter((i) => i.estado !== 'Resuelto');
    return {
      reservas: {
        total: reservas.length,
        hoy: ocupan.filter((r) => r.fecha === hoyIso).length,
        pendientes: porEstado.Pendiente,
        porEstado,
        porDia,
        horaPico,
      },
      recintos: {
        total: recintos.length,
        disponibles: disponibles.length,
        enMantencion: recintos.length - disponibles.length,
        usoPromedioSemana: capacidadSemana ? Math.round((deSemana.length / capacidadSemana) * 100) : 0,
        porRecinto: porRecinto.sort((a, b) => b.reservas - a.reservas),
      },
      incidencias: {
        total: incidencias.length,
        abiertas: abiertas.length,
        criticas: abiertas.filter((i) => i.prioridad === 'Alta').length,
        porCategoria: Object.entries(
          incidencias.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.categoria ?? 'Sin clasificar']: (acc[i.categoria ?? 'Sin clasificar'] ?? 0) + 1 }), {}),
        ).map(([categoria, cantidad]) => ({ categoria, cantidad })),
      },
    };
  }
}

@ApiTags('Metricas')
@ApiBearerAuth()
@Controller('metricas')
export class MetricasController {
  constructor(private readonly servicio: MetricasService) {}

  @Roles('admin')
  @Get()
  @ApiOperation({ summary: 'Indicadores del panel admin: uso, reservas por dia/recinto, incidencias' })
  resumen() {
    return this.servicio.resumen();
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Reserva, Recinto, Incidencia])],
  controllers: [MetricasController],
  providers: [MetricasService],
})
export class MetricasModule {}
