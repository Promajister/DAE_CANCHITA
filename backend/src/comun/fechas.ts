/** Utilidades de fecha (mismas reglas que el frontend: semanas de lunes a domingo, bloques de 1 hora). */

export const HORA_APERTURA = 8;
export const HORA_ULTIMO_BLOQUE = 22;
export const HORAS = Array.from({ length: HORA_ULTIMO_BLOQUE - HORA_APERTURA + 1 }, (_, i) => HORA_APERTURA + i);
export const LIMITE_HORAS_SEMANA = 6;
/** Las reservas se pueden pedir hasta 4 semanas hacia adelante (semana actual + 3). */
export const SEMANAS_RESERVABLES = 4;

export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function desdeIso(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function sumarDias(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

export function hoy(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function lunesDe(d: Date): Date {
  return sumarDias(d, -((d.getDay() + 6) % 7));
}

export function yaPaso(fecha: string, hora: number): boolean {
  const d = desdeIso(fecha);
  d.setHours(hora, 0, 0, 0);
  return d.getTime() <= Date.now();
}

export function ahoraIso(): string {
  const d = new Date();
  return `${iso(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Genera el siguiente correlativo con prefijo, p. ej. DAE-021. */
export function siguienteId(prefijo: string, ids: string[]): string {
  const max = Math.max(0, ...ids.map((x) => Number(x.split('-')[1]) || 0));
  return `${prefijo}-${String(max + 1).padStart(3, '0')}`;
}
