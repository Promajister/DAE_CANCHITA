import { Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, MoreThanOrEqual, Repository } from 'typeorm';
import { LIMITE_HORAS_SEMANA, desdeIso, hoy, iso, lunesDe, sumarDias } from '../comun/fechas.js';
import { Correo, Evento, Recinto, Reserva, Usuario } from '../entidades.js';
import { CorreoService } from './correo.service.js';

export interface Preferencias {
  correo: boolean;
  recordatorio: boolean;
  resumen: boolean;
}

export type EventoReserva = 'aprobada' | 'rechazada' | 'vencida' | 'reactivada';

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const fechaTexto = (f: string) => {
  const d = desdeIso(f);
  return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
};
const bloque = (h: number) => `${String(h).padStart(2, '0')}:00 - ${String(h + 1).padStart(2, '0')}:00`;

/**
 * Avisos por correo segun las preferencias de cada usuario:
 *  - cambios de estado de sus reservas (aprobada / cancelada)
 *  - recordatorio 1 hora antes de una reserva confirmada (revision cada minuto)
 *  - resumen semanal los lunes con horas disponibles y proximos eventos
 */
@Injectable()
export class AvisosService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger('Avisos');
  private reloj?: ReturnType<typeof setInterval>;

  constructor(
    private readonly correo: CorreoService,
    private readonly config: ConfigService,
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    @InjectRepository(Reserva) private readonly reservas: Repository<Reserva>,
    @InjectRepository(Recinto) private readonly recintos: Repository<Recinto>,
    @InjectRepository(Evento) private readonly eventos: Repository<Evento>,
    @InjectRepository(Correo) private readonly correos: Repository<Correo>,
  ) {}

  onModuleInit() {
    if (this.config.get('AVISOS_AUTOMATICOS', 'true') === 'false') return;
    this.reloj = setInterval(() => void this.tareasProgramadas(), 60_000);
    this.reloj.unref?.();
  }

  onModuleDestroy() {
    if (this.reloj) clearInterval(this.reloj);
  }

  private async tareasProgramadas() {
    try {
      await this.enviarRecordatorios();
      const ahora = new Date();
      if (ahora.getDay() === 1 && ahora.getHours() >= 8) await this.enviarResumenSemanal(true);
    } catch (e) {
      this.log.error(`Fallo una tarea de avisos: ${(e as Error).message}`);
    }
  }

  // ------------------------------------------------------------ preferencias

  async preferencias(usuarioId: number): Promise<Preferencias> {
    const u = await this.usuarios.findOneBy({ id: usuarioId });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return { correo: u.avisoCorreo, recordatorio: u.avisoRecordatorio, resumen: u.avisoResumen };
  }

  async guardarPreferencias(usuarioId: number, p: Preferencias): Promise<Preferencias> {
    await this.usuarios.update({ id: usuarioId }, { avisoCorreo: p.correo, avisoRecordatorio: p.recordatorio, avisoResumen: p.resumen });
    return this.preferencias(usuarioId);
  }

  // ------------------------------------------------------------ avisos

  /** Avisa al alumno cuando su reserva cambia de estado (si tiene activados los avisos por correo). */
  async reservaCambio(r: Reserva, evento: EventoReserva): Promise<void> {
    try {
      const u = await this.usuarios.findOneBy({ id: r.usuarioId });
      if (!u?.avisoCorreo) return;
      const recinto = (await this.recintos.findOneBy({ id: r.recintoId }))?.nombre ?? 'Recinto';
      const cuando = `${fechaTexto(r.fecha)} de ${bloque(r.hora)}`;
      const textos: Record<EventoReserva, [string, string]> = {
        aprobada: [`Reserva ${r.id} aprobada`, `Tu reserva en ${recinto} para el ${cuando} fue APROBADA por la DAE.\nPresenta tu credencial universitaria al llegar.`],
        rechazada: [`Reserva ${r.id} cancelada`, `Tu reserva en ${recinto} para el ${cuando} fue CANCELADA por la DAE.\nMotivo: ${r.motivo ?? 'sin motivo informado'}.\nPuedes solicitar otro horario desde la app.`],
        vencida: [`Reserva ${r.id} cancelada`, `Tu solicitud en ${recinto} para el ${cuando} se cancelo porque no fue aprobada a tiempo.`],
        reactivada: [`Reserva ${r.id} reactivada`, `Tu solicitud en ${recinto} para el ${cuando} volvio a quedar Pendiente de aprobacion.`],
      };
      const [asunto, cuerpo] = textos[evento];
      await this.correo.enviar({ usuarioId: u.id, para: u.correo, asunto, texto: this.firmar(u.nombre, cuerpo), tipo: 'reserva' });
    } catch (e) {
      // Un fallo de correo nunca debe deshacer la accion sobre la reserva
      this.log.error(`No se pudo avisar ${r.id}: ${(e as Error).message}`);
    }
  }

  /** Recordatorio para reservas Confirmadas que comienzan dentro de la proxima hora. */
  async enviarRecordatorios(ahora = new Date()): Promise<number> {
    const candidatas = await this.reservas.find({ where: { estado: 'Confirmada', recordatorioEnviado: false, fecha: iso(ahora) } });
    let enviados = 0;
    for (const r of candidatas) {
      const inicio = desdeIso(r.fecha);
      inicio.setHours(r.hora, 0, 0, 0);
      const minutos = (inicio.getTime() - ahora.getTime()) / 60_000;
      if (minutos <= 0 || minutos > 60) continue;
      r.recordatorioEnviado = true;
      await this.reservas.save(r);
      const u = await this.usuarios.findOneBy({ id: r.usuarioId });
      if (!u?.avisoRecordatorio) continue;
      const recinto = (await this.recintos.findOneBy({ id: r.recintoId }))?.nombre ?? 'Recinto';
      await this.correo.enviar({
        usuarioId: u.id,
        para: u.correo,
        asunto: `Recordatorio: tu reserva en ${recinto} es a las ${String(r.hora).padStart(2, '0')}:00`,
        texto: this.firmar(u.nombre, `Te recordamos tu reserva ${r.id} en ${recinto} hoy de ${bloque(r.hora)}.\nSi no puedes asistir, cancelala desde Mis Reservas para liberar el bloque.`),
        tipo: 'recordatorio',
      });
      enviados++;
    }
    return enviados;
  }

  /**
   * Resumen semanal: horas usadas/disponibles y proximos eventos.
   * @param unaVezPorSemana si es true, no reenvia a quien ya recibio el resumen esta semana.
   */
  async enviarResumenSemanal(unaVezPorSemana = false): Promise<number> {
    const lunes = lunesDe(hoy());
    const domingo = sumarDias(lunes, 6);
    const destinatarios = await this.usuarios.find({ where: { avisoResumen: true, rol: 'estudiante' } });
    const eventos = await this.eventos.find({ where: { fecha: Between(iso(hoy()), iso(sumarDias(hoy(), 14))) }, order: { fecha: 'ASC' } });
    let enviados = 0;
    for (const u of destinatarios) {
      if (unaVezPorSemana && (await this.correos.existsBy({ usuarioId: u.id, tipo: 'resumen', enviadoEn: MoreThanOrEqual(iso(lunes)) }))) continue;
      const mias = await this.reservas.find({
        where: { usuarioId: u.id, fecha: Between(iso(lunes), iso(domingo)) },
        order: { fecha: 'ASC', hora: 'ASC' },
      });
      const usadas = mias.filter((r) => r.estado !== 'Cancelada').length;
      const lista = mias
        .filter((r) => r.estado === 'Pendiente' || r.estado === 'Confirmada')
        .map((r) => `  - ${r.id}: ${fechaTexto(r.fecha)} ${bloque(r.hora)} (${r.estado})`);
      const cuerpo = [
        `Resumen de la semana del ${fechaTexto(iso(lunes))} al ${fechaTexto(iso(domingo))}:`,
        '',
        `Horas reservadas: ${usadas} de ${LIMITE_HORAS_SEMANA}. Te quedan ${Math.max(0, LIMITE_HORAS_SEMANA - usadas)} horas disponibles.`,
        ...(lista.length ? ['', 'Tus reservas activas:', ...lista] : []),
        ...(eventos.length ? ['', 'Proximos eventos:', ...eventos.map((e) => `  - ${fechaTexto(e.fecha)}: ${e.titulo} (${e.lugar})`)] : []),
      ].join('\n');
      await this.correo.enviar({ usuarioId: u.id, para: u.correo, asunto: 'Tu resumen semanal DAE', texto: this.firmar(u.nombre, cuerpo), tipo: 'resumen' });
      enviados++;
    }
    return enviados;
  }

  async prueba(usuarioId: number) {
    const u = await this.usuarios.findOneBy({ id: usuarioId });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return this.correo.enviar({
      usuarioId: u.id,
      para: u.correo,
      asunto: 'Correo de prueba - DAE Canchita',
      texto: this.firmar(u.nombre, 'Si recibes este mensaje, los avisos por correo estan funcionando.'),
      tipo: 'prueba',
    });
  }

  private firmar(nombre: string, cuerpo: string) {
    return `Hola ${nombre.split(' ')[0]}:\n\n${cuerpo}\n\nDireccion de Asuntos Estudiantiles - Universidad de Tarapaca\n(Puedes cambiar tus avisos en Perfil > Configuraciones)`;
  }
}
