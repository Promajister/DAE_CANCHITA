import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import nodemailer, { type Transporter } from 'nodemailer';
import { Repository } from 'typeorm';
import { ahoraIso } from '../comun/fechas.js';
import { Correo, type TipoCorreo } from '../entidades.js';

export interface MensajeCorreo {
  usuarioId: number;
  para: string;
  asunto: string;
  texto: string;
  tipo: TipoCorreo;
}

/**
 * Envio de correos con Nodemailer.
 *
 * - Si hay SMTP configurado (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS) se envia de verdad.
 * - Si no, funciona en "modo desarrollo": no sale nada a internet; cada correo se guarda como
 *   archivo .eml en data/correos/ (se abre con Outlook o Thunderbird) y en la bandeja del sistema.
 *
 * CORREO_REDIRIGIR_A permite mandar todos los correos a una sola casilla de pruebas
 * (las cuentas de demostracion tienen correos ficticios).
 */
@Injectable()
export class CorreoService {
  private readonly log = new Logger('Correo');
  private readonly transporte: Transporter;
  readonly modo: 'smtp' | 'local';
  private readonly remitente: string;
  private readonly redirigirA?: string;
  private readonly carpeta?: string;

  constructor(
    config: ConfigService,
    @InjectRepository(Correo) private readonly correos: Repository<Correo>,
  ) {
    const host = config.get<string>('SMTP_HOST');
    this.remitente = config.get<string>('CORREO_REMITENTE', 'DAE Canchita UTA <no-responder@dae-canchita.local>');
    this.redirigirA = config.get<string>('CORREO_REDIRIGIR_A') || undefined;
    if (host) {
      this.modo = 'smtp';
      const puerto = Number(config.get('SMTP_PORT', 587));
      this.transporte = nodemailer.createTransport({
        host,
        port: puerto,
        secure: puerto === 465,
        auth: config.get('SMTP_USER') ? { user: config.get<string>('SMTP_USER')!, pass: config.get<string>('SMTP_PASS', '') } : undefined,
      });
    } else {
      this.modo = 'local';
      this.transporte = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' });
      const db = config.get<string>('DB_PATH', 'data/dae-canchita.sqlite');
      // Con la BD en memoria (pruebas) no se escriben archivos
      if (db && db !== ':memory:') this.carpeta = join(dirname(db), 'correos');
    }
  }

  async enviar(m: MensajeCorreo): Promise<Correo> {
    const para = this.redirigirA ?? m.para;
    const info = await this.transporte.sendMail({ from: this.remitente, to: para, subject: m.asunto, text: m.texto });
    const registro = await this.correos.save(
      this.correos.create({ usuarioId: m.usuarioId, para, asunto: m.asunto, texto: m.texto, tipo: m.tipo, enviadoEn: ahoraIso(), entrega: this.modo }),
    );
    if (this.modo === 'local' && this.carpeta && Buffer.isBuffer(info.message)) {
      mkdirSync(this.carpeta, { recursive: true });
      writeFileSync(join(this.carpeta, `${String(registro.id).padStart(4, '0')}-${m.tipo}.eml`), info.message);
    }
    this.log.log(`${this.modo === 'smtp' ? 'Enviado' : 'Guardado (modo desarrollo)'} → ${para}: ${m.asunto}`);
    return registro;
  }

  bandeja(usuarioId?: number) {
    return this.correos.find({ where: usuarioId ? { usuarioId } : {}, order: { id: 'DESC' }, take: 50 });
  }
}
