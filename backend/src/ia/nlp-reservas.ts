import { Deporte } from '../comun/tipos.js';
import { levenshtein, normalizar } from './texto.js';

/**
 * Motor de comprension de lenguaje natural (NLU) para reservas.
 *
 * Convierte una frase libre en espanol (escrita o dictada por voz) en una
 * intencion y un conjunto de entidades, por ejemplo:
 *
 *   "pichanga el viernes a las 6 de la tarde"
 *   → { intencion: 'reservar', deporte: 'Futbol', fecha: '2026-12-11', hora: 18 }
 *
 * Tecnicas: puntaje de palabras clave para la intencion, expresiones regulares
 * para fechas/horas, diccionario de sinonimos y jerga local, y coincidencia
 * difusa (Levenshtein) para tolerar errores de tipeo o de dictado.
 */

export type Intencion =
  | 'reservar'
  | 'disponibilidad'
  | 'mis_reservas'
  | 'confirmar'
  | 'negar'
  | 'saludo'
  | 'ayuda'
  | 'desconocida';

/** Lo minimo que el NLU necesita saber de un recinto. */
export interface RecintoNlu {
  id: number;
  nombre: string;
  deportes: Deporte[];
}

export interface ResultadoNlu {
  intencion: Intencion;
  recintoId?: number;
  deporte?: Deporte;
  fecha?: string; // YYYY-MM-DD
  hora?: number; // 8..22
  confianza: number; // 0..1
  horaFueraDeRango?: boolean;
}

export const HORA_APERTURA = 8;
export const HORA_ULTIMO_BLOQUE = 22;

/** Sinonimos y jerga → deporte. */
export const SINONIMOS_DEPORTE: Record<Deporte, string[]> = {
  Futbol: ['futbol', 'pichanga', 'futbolito', 'baby futbol', 'soccer', 'pelota'],
  Tenis: ['tenis', 'raqueta'],
  Baloncesto: ['baloncesto', 'basquet', 'basquetbol', 'basket', 'basketball'],
  Voleibol: ['voleibol', 'voley', 'volley', 'volei', 'volleyball'],
  Handball: ['handball', 'balonmano'],
  Yoga: ['yoga'],
  Crossfit: ['crossfit'],
  Gimnasia: ['gimnasia'],
};

/** Palabras de los nombres de recinto que no sirven para distinguirlos. */
const GENERICAS = new Set(['cancha', 'canchas', 'de', 'del', 'la', 'el', '11v11']);

const PALABRAS_INTENCION: Record<Exclude<Intencion, 'desconocida'>, string[]> = {
  reservar: [
    'reserva',
    'reservar',
    'reservame',
    'agenda',
    'agendar',
    'agendame',
    'quiero',
    'necesito',
    'arrendar',
    'pedir',
    'solicitar',
    'jugar',
    'ocupar',
  ],
  disponibilidad: [
    'disponible',
    'disponibilidad',
    'libre',
    'libres',
    'horarios',
    'hay hora',
    'que horas',
    'cuando',
  ],
  mis_reservas: ['mis reservas', 'mis solicitudes', 'estado de mi', 'mis horas', 'que reserve'],
  confirmar: [
    'si',
    'confirmo',
    'confirmar',
    'dale',
    'ok',
    'okay',
    'correcto',
    'perfecto',
    'de acuerdo',
    'ya po',
    'listo',
  ],
  negar: ['no', 'cancela', 'cancelar', 'mejor no', 'olvidalo', 'nada'],
  saludo: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'que tal', 'hey'],
  ayuda: ['ayuda', 'como funciona', 'que puedes hacer', 'help', 'opciones'],
};

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const NUMEROS: Record<string, number> = {
  una: 1,
  uno: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
};

function contieneFrase(texto: string, frase: string): boolean {
  return new RegExp(`(^|\\s)${frase}(\\s|$)`).test(texto);
}

function aIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function sumarDias(base: Date, n: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + n);
  return d;
}

export function detectarIntencion(texto: string): { intencion: Intencion; puntaje: number } {
  const t = normalizar(texto);
  let mejor: Intencion = 'desconocida';
  let puntaje = 0;
  for (const [intencion, palabras] of Object.entries(PALABRAS_INTENCION) as [
    Intencion,
    string[],
  ][]) {
    const p = palabras.reduce((acc, w) => acc + (contieneFrase(t, w) ? w.split(' ').length : 0), 0);
    if (p > puntaje) {
      mejor = intencion;
      puntaje = p;
    }
  }
  return { intencion: mejor, puntaje };
}

function palabraParecida(palabras: string[], objetivo: string): boolean {
  if (objetivo.length < 4) return palabras.includes(objetivo);
  const tolerancia = objetivo.length > 6 ? 2 : 1;
  return palabras.some((w) => w.length >= 4 && levenshtein(w, objetivo) <= tolerancia);
}

export function extraerDeporte(texto: string): Deporte | undefined {
  const t = normalizar(texto);
  const palabras = t.split(' ');
  for (const [deporte, sinonimos] of Object.entries(SINONIMOS_DEPORTE) as [Deporte, string[]][]) {
    if (sinonimos.some((s) => contieneFrase(t, s))) return deporte;
  }
  for (const [deporte, sinonimos] of Object.entries(SINONIMOS_DEPORTE) as [Deporte, string[]][]) {
    if (sinonimos.some((s) => !s.includes(' ') && palabraParecida(palabras, s))) return deporte;
  }
  return undefined;
}

/**
 * Identifica el recinto: primero por palabras distintivas del nombre
 * ("azul", "techado", "multiuso"...), luego por el deporte mencionado.
 */
export function extraerRecinto(texto: string, recintos: RecintoNlu[]): number | undefined {
  const palabras = normalizar(texto).split(' ');
  let mejor: { id: number; puntaje: number } | undefined;
  for (const r of recintos) {
    const claves = normalizar(r.nombre)
      .split(' ')
      .filter((w) => !GENERICAS.has(w));
    // "gimnasio" a secas es ambiguo: solo suma poco
    const puntaje = claves.reduce(
      (acc, c) => acc + (palabraParecida(palabras, c) ? (c === 'gimnasio' ? 1 : 3) : 0),
      0,
    );
    if (puntaje > (mejor?.puntaje ?? 0)) mejor = { id: r.id, puntaje };
  }
  if (mejor && mejor.puntaje >= 3) return mejor.id;

  const deporte = extraerDeporte(texto);
  if (deporte) {
    const candidatos = recintos.filter((r) => r.deportes.includes(deporte));
    // si ademas dijo "gimnasio", preferir un gimnasio con ese deporte
    const gim = mejor ? candidatos.find((r) => r.id === mejor!.id) : undefined;
    return (gim ?? candidatos[0])?.id;
  }
  return mejor?.id;
}

/** Extrae una fecha relativa o absoluta. `hoy` es inyectable para pruebas deterministas. */
export function extraerFecha(texto: string, hoy: Date = new Date()): string | undefined {
  // "de la manana" se refiere a la hora, no al dia de manana
  const t = normalizar(texto).replace(/de la manana|por la manana|en la manana/g, ' ');

  if (contieneFrase(t, 'pasado manana')) return aIso(sumarDias(hoy, 2));
  if (contieneFrase(t, 'manana')) return aIso(sumarDias(hoy, 1));
  if (contieneFrase(t, 'hoy') || contieneFrase(t, 'esta tarde') || contieneFrase(t, 'esta noche'))
    return aIso(hoy);

  const isoM = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoM) return `${isoM[1]}-${isoM[2]}-${isoM[3]}`;

  const corta = t.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (corta) {
    const dia = Number(corta[1]);
    const mes = Number(corta[2]) - 1;
    let anio = corta[3] ? Number(corta[3]) : hoy.getFullYear();
    if (anio < 100) anio += 2000;
    const d = new Date(anio, mes, dia);
    if (!corta[3] && d < sumarDias(hoy, 0)) d.setFullYear(anio + 1);
    if (d.getMonth() === mes) return aIso(d);
  }

  const larga = t.match(new RegExp(`\\b(\\d{1,2}) de (${MESES.join('|')})\\b`));
  if (larga) {
    const d = new Date(hoy.getFullYear(), MESES.indexOf(larga[2]), Number(larga[1]));
    if (d < sumarDias(hoy, 0)) d.setFullYear(hoy.getFullYear() + 1);
    return aIso(d);
  }

  for (let i = 0; i < DIAS.length; i++) {
    if (contieneFrase(t, DIAS[i])) {
      // proxima ocurrencia del dia; si es hoy y se dice "proximo", la semana siguiente
      let delta = (i - hoy.getDay() + 7) % 7;
      if (delta === 0 && (contieneFrase(t, 'proximo') || contieneFrase(t, 'siguiente'))) delta = 7;
      return aIso(sumarDias(hoy, delta));
    }
  }
  return undefined;
}

/** Extrae la hora de inicio del bloque (0..23). */
export function extraerHora(texto: string): { hora?: number; fueraDeRango?: boolean } {
  const t = normalizar(texto);
  let h: number | undefined;

  const hhmm = t.match(/\b(\d{1,2}):(\d{2})\b/);
  const conSufijo = t.match(/\b(\d{1,2})\s*(am|pm|hrs|hr|horas|h)\b/);
  const alas = t.match(/\ba las? (\d{1,2}|\w+)\b/);

  if (hhmm) h = Number(hhmm[1]);
  else if (conSufijo) {
    h = Number(conSufijo[1]);
    if (conSufijo[2] === 'pm' && h < 12) h += 12;
    if (conSufijo[2] === 'am' && h === 12) h = 0;
  } else if (alas) {
    h = /^\d+$/.test(alas[1]) ? Number(alas[1]) : NUMEROS[alas[1]];
  } else if (contieneFrase(t, 'mediodia')) h = 12;

  if (h === undefined || Number.isNaN(h)) return {};

  const tarde = /de la tarde|de la noche|\bpm\b/.test(t);
  const manana = /de la manana|\bam\b/.test(t);
  if (tarde && h < 12) h += 12;
  // Sin AM/PM: 1–7 se asume de la tarde (los recintos abren a las 08:00)
  if (!tarde && !manana && h >= 1 && h <= 7) h += 12;

  return { hora: h, fueraDeRango: h < HORA_APERTURA || h > HORA_ULTIMO_BLOQUE };
}

/** Pipeline completo de NLU. */
export function interpretar(
  texto: string,
  recintos: RecintoNlu[],
  hoy: Date = new Date(),
): ResultadoNlu {
  const { intencion: base, puntaje } = detectarIntencion(texto);
  const recintoId = extraerRecinto(texto, recintos);
  const deporte = extraerDeporte(texto);
  const fecha = extraerFecha(texto, hoy);
  const { hora, fueraDeRango } = extraerHora(texto);

  let intencion = base;
  // Entidades de reserva sin verbo claro → se asume intencion de reservar
  if (
    (intencion === 'desconocida' || intencion === 'saludo') &&
    recintoId &&
    (fecha || hora !== undefined)
  )
    intencion = 'reservar';
  // "¿esta libre el gimnasio...?" prima sobre "quiero"
  if (
    intencion === 'reservar' &&
    /disponib|libre|que horas|hay hora/.test(normalizar(texto)) &&
    hora === undefined
  )
    intencion = 'disponibilidad';

  const entidades = [recintoId, fecha, hora].filter((x) => x !== undefined).length;
  const confianza =
    intencion === 'desconocida' ? 0 : Math.min(1, 0.4 + 0.15 * puntaje + 0.15 * entidades);

  return {
    intencion,
    recintoId,
    deporte,
    fecha,
    hora,
    confianza: Number(confianza.toFixed(2)),
    horaFueraDeRango: fueraDeRango,
  };
}
