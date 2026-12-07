import { Injectable, NgZone, inject, signal } from '@angular/core';
import { Clasificacion, ClasificadorIncidencias } from './clasificador-incidencias';

/* Tipos mínimos de la Web Speech API (no incluidos en lib.dom de TypeScript) */
interface ReconocimientoVoz {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type ConstructorReconocimiento = new () => ReconocimientoVoz;

/**
 * Fachada de los servicios de Inteligencia Artificial del sistema:
 *  - Clasificación automática de incidencias (Naive Bayes, entrenado al iniciar).
 *  - Reconocimiento de voz en español (Web Speech API) para el asistente.
 */
@Injectable({ providedIn: 'root' })
export class IaService {
  private readonly zone = inject(NgZone);
  private readonly clasificador = new ClasificadorIncidencias();

  readonly escuchando = signal(false);

  clasificarIncidencia(texto: string): Clasificacion {
    return this.clasificador.clasificar(texto);
  }

  private get Reconocimiento(): ConstructorReconocimiento | undefined {
    const w = globalThis as unknown as Record<string, ConstructorReconocimiento | undefined>;
    return w['SpeechRecognition'] ?? w['webkitSpeechRecognition'];
  }

  get vozDisponible(): boolean {
    return !!this.Reconocimiento;
  }

  /** Escucha una frase en español de Chile y la devuelve como texto. */
  escuchar(): Promise<string> {
    const Ctor = this.Reconocimiento;
    if (!Ctor)
      return Promise.reject(
        new Error('Tu navegador no soporta reconocimiento de voz (usa Chrome o Edge).'),
      );
    return new Promise((resolve, reject) => {
      const rec = new Ctor();
      rec.lang = 'es-CL';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      let texto = '';
      rec.onresult = (ev) => (texto = ev.results[0]?.[0]?.transcript ?? '');
      rec.onerror = (ev) =>
        this.zone.run(() => {
          this.escuchando.set(false);
          reject(
            new Error(
              ev.error === 'not-allowed'
                ? 'Permiso de micrófono denegado.'
                : `Error de voz: ${ev.error}`,
            ),
          );
        });
      rec.onend = () =>
        this.zone.run(() => {
          this.escuchando.set(false);
          resolve(texto);
        });
      this.escuchando.set(true);
      rec.start();
    });
  }
}
