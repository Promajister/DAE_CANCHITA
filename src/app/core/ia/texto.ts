/**
 * Utilidades de procesamiento de lenguaje natural (PLN) en español,
 * compartidas por el asistente de reservas y el clasificador de incidencias.
 */

/** Minúsculas, sin tildes ni signos de puntuación, espacios normalizados. */
export function normalizar(texto: string): string {
  return (texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;()"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const STOPWORDS = new Set(
  (
    'a al algo algun alguna algunas alguno algunos ante con contra cual cuando de del desde donde ' +
    'el ella ellas ellos en entre era es esa esas ese eso esos esta estaba estan estas este esto estos ' +
    'fue ha hay la las le les lo los mas me mi mis muy no nos o para pero por que se sea ser si sin ' +
    'sobre su sus tambien te tiene tu un una uno unos y ya yo hace hoy esta estan favor porfa'
  ).split(' '),
);

/** Stemming ligero para español (recorta sufijos frecuentes). */
export function raiz(palabra: string): string {
  if (palabra.length <= 4) return palabra;
  const sufijos = [
    'aciones',
    'acion',
    'mente',
    'ando',
    'iendo',
    'ados',
    'idas',
    'idos',
    'adas',
    'ado',
    'ada',
    'ido',
    'ida',
    'es',
    'as',
    'os',
    's',
    'a',
    'o',
    'e',
  ];
  for (const s of sufijos) {
    if (palabra.endsWith(s) && palabra.length - s.length >= 4) return palabra.slice(0, -s.length);
  }
  return palabra;
}

/** Tokeniza: normaliza, elimina stopwords y aplica stemming. */
export function tokenizar(texto: string): string[] {
  return normalizar(texto)
    .split(' ')
    .filter((t) => t.length > 1 && !STOPWORDS.has(t) && !/^\d+$/.test(t))
    .map(raiz);
}

/** Distancia de edición (Levenshtein) para tolerar errores de tipeo. */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + costo);
    }
    prev = cur;
  }
  return prev[b.length];
}
