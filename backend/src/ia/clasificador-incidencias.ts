import { CategoriaIncidencia, PrioridadIncidencia } from '../comun/tipos.js';
import { tokenizar } from './texto.js';
import { DATASET_INCIDENCIAS, EjemploIncidencia } from './dataset-incidencias.js';

/**
 * Clasificador Naive Bayes multinomial (aprendizaje automático supervisado).
 *
 * Se entrena en el navegador al iniciar la app con un corpus etiquetado de
 * reportes reales/tipificados y predice, a partir del texto libre que escribe
 * el estudiante:
 *   - la categoría de la incidencia (a qué equipo DAE derivarla), y
 *   - la prioridad (Alta / Media / Baja) para ordenar la cola de atención.
 *
 * Devuelve además la probabilidad de cada clase y las palabras que más
 * aportaron a la decisión (explicabilidad), lo que permite al administrador
 * entender y corregir la sugerencia.
 */
export class NaiveBayes<C extends string> {
  private readonly conteoClase = new Map<C, number>();
  private readonly conteoPalabras = new Map<C, Map<string, number>>();
  private readonly totalPalabras = new Map<C, number>();
  private readonly vocabulario = new Set<string>();
  private totalDocs = 0;

  constructor(private readonly alfa = 1) {}

  entrenar(ejemplos: { texto: string; clase: C }[]): this {
    for (const { texto, clase } of ejemplos) {
      this.totalDocs++;
      this.conteoClase.set(clase, (this.conteoClase.get(clase) ?? 0) + 1);
      const mapa = this.conteoPalabras.get(clase) ?? new Map<string, number>();
      for (const tok of tokenizar(texto)) {
        this.vocabulario.add(tok);
        mapa.set(tok, (mapa.get(tok) ?? 0) + 1);
        this.totalPalabras.set(clase, (this.totalPalabras.get(clase) ?? 0) + 1);
      }
      this.conteoPalabras.set(clase, mapa);
    }
    return this;
  }

  get clases(): C[] {
    return [...this.conteoClase.keys()];
  }

  private logVerosimilitud(clase: C, tok: string): number {
    const n = this.conteoPalabras.get(clase)?.get(tok) ?? 0;
    const total = this.totalPalabras.get(clase) ?? 0;
    return Math.log((n + this.alfa) / (total + this.alfa * this.vocabulario.size));
  }

  predecir(texto: string): {
    clase: C;
    probabilidades: Record<C, number>;
    claves: string[];
    tokensConocidos: number;
  } {
    const tokens = tokenizar(texto);
    const conocidos = tokens.filter((t) => this.vocabulario.has(t));
    const logs = {} as Record<C, number>;
    for (const c of this.clases) {
      let lp = Math.log((this.conteoClase.get(c) ?? 0) / this.totalDocs);
      for (const tok of conocidos) lp += this.logVerosimilitud(c, tok);
      logs[c] = lp;
    }
    // softmax estable para obtener probabilidades normalizadas
    const max = Math.max(...Object.values<number>(logs));
    const exp = Object.fromEntries(this.clases.map((c) => [c, Math.exp(logs[c] - max)])) as Record<
      C,
      number
    >;
    const suma = Object.values<number>(exp).reduce((a, b) => a + b, 0);
    const probabilidades = Object.fromEntries(
      this.clases.map((c) => [c, Number((exp[c] / suma).toFixed(3))]),
    ) as Record<C, number>;
    const clase = this.clases.reduce((a, b) => (probabilidades[b] > probabilidades[a] ? b : a));

    // Palabras más discriminantes a favor de la clase ganadora
    const claves = [...new Set(conocidos)]
      .map((tok) => ({
        tok,
        peso:
          this.logVerosimilitud(clase, tok) -
          Math.max(
            ...this.clases.filter((c) => c !== clase).map((c) => this.logVerosimilitud(c, tok)),
          ),
      }))
      .filter((x) => x.peso > 0)
      .sort((a, b) => b.peso - a.peso)
      .slice(0, 3)
      .map((x) => x.tok);

    return { clase, probabilidades, claves, tokensConocidos: conocidos.length };
  }
}

export interface Clasificacion {
  categoria: CategoriaIncidencia;
  prioridad: PrioridadIncidencia;
  confianza: number; // probabilidad de la categoría elegida (0..1)
  probabilidadesCategoria: Record<CategoriaIncidencia, number>;
  probabilidadesPrioridad: Record<PrioridadIncidencia, number>;
  palabrasClave: string[];
  /** false cuando el texto es demasiado corto o no contiene vocabulario conocido. */
  suficiente: boolean;
}

/** Reglas de seguridad que elevan la prioridad sin importar el modelo (human-in-the-loop). */
const PALABRAS_CRITICAS =
  /herid|sangr|electric|cable|incendi|fuego|humo|desmay|accident|fractur|derrumb|vidrio/;

export class ClasificadorIncidencias {
  private readonly modeloCategoria: NaiveBayes<CategoriaIncidencia>;
  private readonly modeloPrioridad: NaiveBayes<PrioridadIncidencia>;

  constructor(dataset: EjemploIncidencia[] = DATASET_INCIDENCIAS) {
    this.modeloCategoria = new NaiveBayes<CategoriaIncidencia>().entrenar(
      dataset.map((d) => ({ texto: d.texto, clase: d.categoria })),
    );
    this.modeloPrioridad = new NaiveBayes<PrioridadIncidencia>().entrenar(
      dataset.map((d) => ({ texto: d.texto, clase: d.prioridad })),
    );
  }

  clasificar(texto: string): Clasificacion {
    const cat = this.modeloCategoria.predecir(texto);
    const pri = this.modeloPrioridad.predecir(texto);
    let prioridad = pri.clase;
    if (PALABRAS_CRITICAS.test(texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''))) {
      prioridad = 'Alta';
    }
    return {
      categoria: cat.clase,
      prioridad,
      confianza: cat.probabilidades[cat.clase],
      probabilidadesCategoria: cat.probabilidades,
      probabilidadesPrioridad: pri.probabilidades,
      palabrasClave: cat.claves,
      suficiente: cat.tokensConocidos >= 1,
    };
  }
}

/** Métricas de evaluación del modelo (exactitud y matriz de confusión). */
export function evaluar(
  clasificador: ClasificadorIncidencias,
  pruebas: EjemploIncidencia[],
): {
  exactitudCategoria: number;
  exactitudPrioridad: number;
  confusion: Record<string, Record<string, number>>;
} {
  let okCat = 0;
  let okPri = 0;
  const confusion: Record<string, Record<string, number>> = {};
  for (const p of pruebas) {
    const r = clasificador.clasificar(p.texto);
    if (r.categoria === p.categoria) okCat++;
    if (r.prioridad === p.prioridad) okPri++;
    confusion[p.categoria] ??= {};
    confusion[p.categoria][r.categoria] = (confusion[p.categoria][r.categoria] ?? 0) + 1;
  }
  return {
    exactitudCategoria: okCat / pruebas.length,
    exactitudPrioridad: okPri / pruebas.length,
    confusion,
  };
}
