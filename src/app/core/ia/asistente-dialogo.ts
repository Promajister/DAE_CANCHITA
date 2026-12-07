import { EstadoCelda, EstadoRecinto } from '../../shared/models';
import {
  HORA_APERTURA,
  HORA_ULTIMO_BLOQUE,
  RecintoNlu,
  ResultadoNlu,
  interpretar,
} from './nlp-reservas';
import { normalizar } from './texto';

/**
 * Gestor de dialogo del asistente (maquina de estados con "slot filling").
 * Mantiene el contexto entre turnos: si el usuario dice "quiero el gimnasio azul"
 * y luego "manana a las 7", combina ambas frases en una unica solicitud.
 *
 * No depende de Angular: recibe un "puerto" con las operaciones de datos,
 * lo que permite probarlo de forma aislada y cambiar la fuente de datos.
 */

export interface Borrador {
  recintoId?: number;
  fecha?: string;
  hora?: number;
}

export interface PuertoReservas {
  recintos(): (RecintoNlu & { estado: EstadoRecinto })[];
  /** Estado del bloque en la grilla de disponibilidad (libre, reservado, mantenimiento, pasado, mireserva). */
  estadoBloque(recintoId: number, fecha: string, hora: number): EstadoCelda;
  /** Reglas del estudiante (choque de horario, limite semanal). Devuelve '' si puede reservar. */
  motivoRechazo(fecha: string, hora: number): string;
  crearReserva(recintoId: number, fecha: string, hora: number): string;
  misReservas(): { id: string; recintoId: number; fecha: string; hora: number; estado: string }[];
}

export interface Respuesta {
  texto: string;
  sugerencias?: string[];
  reservaCreada?: string;
  nlu: ResultadoNlu;
}

const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
const fmtFecha = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
};
const isoDe = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export class DialogoReservas {
  borrador: Borrador = {};
  esperandoConfirmacion = false;

  constructor(
    private readonly puerto: PuertoReservas,
    private readonly reloj: () => Date = () => new Date(),
  ) {}

  reiniciar() {
    this.borrador = {};
    this.esperandoConfirmacion = false;
  }

  private nombre(id: number) {
    return this.puerto.recintos().find((r) => r.id === id)?.nombre ?? 'Recinto';
  }

  horasLibres(recintoId: number, fecha: string): number[] {
    const libres: number[] = [];
    for (let h = HORA_APERTURA; h <= HORA_ULTIMO_BLOQUE; h++) {
      if (this.puerto.estadoBloque(recintoId, fecha, h) === 'libre') libres.push(h);
    }
    return libres;
  }

  procesar(mensaje: string): Respuesta {
    const hoy = this.reloj();
    const nlu = interpretar(mensaje, this.puerto.recintos(), hoy);

    if (this.esperandoConfirmacion) {
      const t = normalizar(mensaje);
      if (
        /^(si|confirm|dale|ok|ya|listo|perfecto|correcto|de acuerdo|hazlo)/.test(t) ||
        nlu.intencion === 'confirmar'
      )
        return this.confirmar(nlu);
      if (/^no\b/.test(t) || nlu.intencion === 'negar') {
        this.reiniciar();
        return { texto: 'Listo, no envie la solicitud. ¿Quieres reservar otra cosa?', nlu };
      }
      this.esperandoConfirmacion = false; // cambio algun dato antes de confirmar
    }

    const sinEntidades = !nlu.recintoId && !nlu.fecha && nlu.hora === undefined;
    switch (nlu.intencion) {
      case 'saludo':
        if (sinEntidades)
          return {
            texto:
              '¡Hola! Soy el asistente de reservas DAE. Dime que recinto o deporte quieres, el dia y la hora.',
            sugerencias: [
              'Pichanga manana a las 6 de la tarde',
              '¿Que horas hay libres en el Gimnasio Azul hoy?',
            ],
            nlu,
          };
        break;
      case 'ayuda':
        return {
          texto:
            'Puedo solicitar reservas, consultar horarios libres y mostrar tus solicitudes. Escribe o dicta frases como ' +
            '"voley en el gimnasio rojo el viernes a las 7" o "¿esta libre el techado manana?".',
          sugerencias: ['Mis reservas', '¿Que horas hay libres en canchas multiuso manana?'],
          nlu,
        };
      case 'mis_reservas': {
        const lista = this.puerto.misReservas().slice(0, 6);
        return {
          texto: lista.length
            ? 'Tus ultimas solicitudes:\n' +
              lista
                .map(
                  (r) =>
                    `• ${r.id} — ${this.nombre(r.recintoId)}, ${fmtFecha(r.fecha)} ${hh(r.hora)} (${r.estado})`,
                )
                .join('\n')
            : 'Aun no tienes solicitudes registradas.',
          nlu,
        };
      }
      case 'disponibilidad': {
        this.fusionar(nlu);
        const recintoId = this.borrador.recintoId;
        const fecha = this.borrador.fecha ?? isoDe(hoy);
        if (!recintoId)
          return {
            texto: '¿De que recinto quieres ver la disponibilidad?',
            sugerencias: this.nombresDisponibles(),
            nlu,
          };
        const aviso = this.avisoRecinto(recintoId);
        if (aviso) return { ...aviso, nlu };
        this.borrador.fecha = fecha;
        const libres = this.horasLibres(recintoId, fecha);
        return {
          texto: libres.length
            ? `${this.nombre(recintoId)} el ${fmtFecha(fecha)} tiene libres: ${libres.map(hh).join(', ')}. ¿Cual quieres?`
            : `${this.nombre(recintoId)} no tiene horas libres el ${fmtFecha(fecha)}.`,
          sugerencias: libres.slice(0, 4).map((h) => `A las ${hh(h)}`),
          nlu,
        };
      }
      case 'desconocida':
      case 'confirmar':
      case 'negar':
        if (sinEntidades && !this.tieneBorrador())
          return {
            texto:
              'No entendi bien. Prueba con algo como "reservar el Gimnasio Azul el jueves a las 10 de la manana".',
            sugerencias: ['Ayuda'],
            nlu,
          };
    }

    if (nlu.horaFueraDeRango)
      return {
        texto: 'Los bloques de reserva van de 08:00 a 22:00. Elige otra hora, por favor.',
        nlu,
      };
    this.fusionar(nlu);
    return this.siguientePaso(nlu);
  }

  private nombresDisponibles() {
    return this.puerto
      .recintos()
      .filter((r) => r.estado === 'Disponible')
      .map((r) => r.nombre);
  }

  /** Si el recinto no esta disponible, propone otros con el mismo deporte. */
  private avisoRecinto(recintoId: number): Omit<Respuesta, 'nlu'> | null {
    const r = this.puerto.recintos().find((x) => x.id === recintoId);
    if (!r || r.estado === 'Disponible') return null;
    this.borrador.recintoId = undefined;
    const alternativas = this.puerto
      .recintos()
      .filter((x) => x.estado === 'Disponible' && x.deportes.some((d) => r.deportes.includes(d)))
      .map((x) => x.nombre);
    return {
      texto: `${r.nombre} esta en estado ${r.estado}. ${alternativas.length ? 'Te sugiero: ' + alternativas.join(', ') + '.' : 'Elige otro recinto.'}`,
      sugerencias: alternativas.length ? alternativas : this.nombresDisponibles(),
    };
  }

  private siguientePaso(nlu: ResultadoNlu): Respuesta {
    const { recintoId, fecha, hora } = this.borrador;
    if (!recintoId)
      return {
        texto: '¿Que recinto quieres reservar?',
        sugerencias: this.nombresDisponibles(),
        nlu,
      };
    const aviso = this.avisoRecinto(recintoId);
    if (aviso) return { ...aviso, nlu };
    const nombre = this.nombre(recintoId);
    if (!fecha)
      return {
        texto: `¿Para que dia quieres ${nombre}?`,
        sugerencias: ['Hoy', 'Manana', 'El viernes'],
        nlu,
      };
    if (fecha < isoDe(this.reloj())) {
      this.borrador.fecha = undefined;
      return { texto: 'Esa fecha ya paso. ¿Para que dia la quieres?', nlu };
    }
    if (hora === undefined) {
      const libres = this.horasLibres(recintoId, fecha);
      return {
        texto: libres.length
          ? `¿A que hora? ${nombre} el ${fmtFecha(fecha)} tiene libres: ${libres.slice(0, 6).map(hh).join(', ')}${libres.length > 6 ? '…' : ''}`
          : `${nombre} no tiene horas libres el ${fmtFecha(fecha)}. Prueba otro dia.`,
        sugerencias: libres.slice(0, 4).map((h) => `A las ${hh(h)}`),
        nlu,
      };
    }
    const estado = this.puerto.estadoBloque(recintoId, fecha, hora);
    if (estado !== 'libre') {
      const motivo =
        estado === 'pasado'
          ? 'ese horario ya paso'
          : estado === 'mantenimiento'
            ? 'ese bloque esta en mantenimiento'
            : estado === 'mireserva'
              ? 'ya lo tienes reservado a esa hora'
              : 'ya esta ocupado a esa hora';
      const alternativas = this.horasLibres(recintoId, fecha)
        .sort((a, b) => Math.abs(a - hora) - Math.abs(b - hora))
        .slice(0, 3);
      this.borrador.hora = undefined;
      return {
        texto: `${nombre} ${motivo}. ${alternativas.length ? 'Te propongo: ' + alternativas.map(hh).join(', ') + '.' : 'No quedan horas libres ese dia.'}`,
        sugerencias: alternativas.map((h) => `A las ${hh(h)}`),
        nlu,
      };
    }
    const rechazo = this.puerto.motivoRechazo(fecha, hora);
    if (rechazo) {
      this.borrador.hora = undefined;
      return { texto: rechazo, nlu };
    }
    this.esperandoConfirmacion = true;
    return {
      texto: `¿Confirmo la solicitud de ${nombre} el ${fmtFecha(fecha)} a las ${hh(hora)}?`,
      sugerencias: ['Si, confirmar', 'No'],
      nlu,
    };
  }

  private confirmar(nlu: ResultadoNlu): Respuesta {
    const { recintoId, fecha, hora } = this.borrador;
    try {
      const id = this.puerto.crearReserva(recintoId!, fecha!, hora!);
      this.reiniciar();
      return {
        texto: `✅ Solicitud ${id} enviada. Queda pendiente de aprobacion DAE.`,
        reservaCreada: id,
        nlu,
      };
    } catch (e) {
      this.esperandoConfirmacion = false;
      return { texto: `No pude crear la reserva: ${(e as Error).message}`, nlu };
    }
  }

  private fusionar(nlu: ResultadoNlu) {
    if (nlu.recintoId) this.borrador.recintoId = nlu.recintoId;
    if (nlu.fecha) this.borrador.fecha = nlu.fecha;
    if (nlu.hora !== undefined && !nlu.horaFueraDeRango) this.borrador.hora = nlu.hora;
  }

  private tieneBorrador() {
    return !!(this.borrador.recintoId || this.borrador.fecha || this.borrador.hora !== undefined);
  }
}
