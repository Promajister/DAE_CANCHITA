export const DIAS = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];
export const DIAS_CORTOS = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const HORAS = Array.from({ length: 15 }, (_, i) => 8 + i);

export function iso(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function desdeIso(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function sumarDias(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function lunesDe(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dia = (r.getDay() + 6) % 7;
  return sumarDias(r, -dia);
}

export function hoy(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function hoyIso(): string {
  return iso(hoy());
}

export function indiceDia(fecha: string): number {
  return (desdeIso(fecha).getDay() + 6) % 7;
}

export function hora(h: number): string {
  return `${`${h}`.padStart(2, '0')}:00`;
}

export function rangoHora(h: number): string {
  return `${hora(h)} - ${hora(h + 1)}`;
}

export function fechaLarga(fecha: string): string {
  const d = desdeIso(fecha);
  return `${DIAS[indiceDia(fecha)]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function fechaMedia(fecha: string): string {
  const d = desdeIso(fecha);
  return `${DIAS_CORTOS[indiceDia(fecha)]} ${d.getDate()} ${MESES_CORTOS[d.getMonth()].toLowerCase()}`;
}

export function fechaCorta(fecha: string): string {
  const d = desdeIso(fecha);
  return `${`${d.getDate()}`.padStart(2, '0')}/${`${d.getMonth() + 1}`.padStart(2, '0')}/${d.getFullYear()}`;
}

export function fechaHora(valor: string): string {
  const [f, h] = valor.split('T');
  return h ? `${fechaCorta(f)} ${h.slice(0, 5)}` : fechaCorta(f);
}

export function yaPaso(fecha: string, h: number): boolean {
  const d = desdeIso(fecha);
  d.setHours(h, 0, 0, 0);
  return d.getTime() <= Date.now();
}

export function rangoSemana(lunes: Date): string {
  const dom = sumarDias(lunes, 6);
  const mismoMes = lunes.getMonth() === dom.getMonth();
  const ini = mismoMes ? `${lunes.getDate()}` : `${lunes.getDate()} de ${MESES[lunes.getMonth()]}`;
  return `${ini} - ${dom.getDate()} de ${MESES[dom.getMonth()]}, ${dom.getFullYear()}`;
}
