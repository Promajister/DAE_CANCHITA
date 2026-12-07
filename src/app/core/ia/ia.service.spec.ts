import { TestBed } from '@angular/core/testing';
import { IaService } from './ia.service';

/** Doble de prueba de la Web Speech API para simular el micrófono. */
class FakeSpeechRecognition {
  static frase = 'reserva el gimnasio mañana a las 10';
  static error: string | null = null;
  lang = '';
  interimResults = true;
  maxAlternatives = 0;
  onresult: ((ev: unknown) => void) | null = null;
  onerror: ((ev: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  start() {
    queueMicrotask(() => {
      if (FakeSpeechRecognition.error) this.onerror?.({ error: FakeSpeechRecognition.error });
      else this.onresult?.({ results: [[{ transcript: FakeSpeechRecognition.frase }]] });
      this.onend?.();
    });
  }
  stop() {}
}

describe('IaService', () => {
  let ia: IaService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    ia = TestBed.inject(IaService);
  });

  afterEach(() => {
    delete (globalThis as Record<string, unknown>)['webkitSpeechRecognition'];
    FakeSpeechRecognition.error = null;
  });

  it('expone el clasificador de incidencias', () => {
    expect(ia.clasificarIncidencia('focos apagados en la cancha').categoria).toBe('Iluminacion');
  });

  it('rechaza el dictado si el navegador no soporta voz', async () => {
    expect(ia.vozDisponible).toBe(false);
    await expect(ia.escuchar()).rejects.toThrow(/no soporta/);
  });

  it('transcribe voz a texto en español (es-CL)', async () => {
    (globalThis as Record<string, unknown>)['webkitSpeechRecognition'] = FakeSpeechRecognition;
    expect(ia.vozDisponible).toBe(true);
    const p = ia.escuchar();
    expect(ia.escuchando()).toBe(true);
    await expect(p).resolves.toBe('reserva el gimnasio mañana a las 10');
    expect(ia.escuchando()).toBe(false);
  });

  it('informa si se deniega el permiso de micrófono', async () => {
    (globalThis as Record<string, unknown>)['webkitSpeechRecognition'] = FakeSpeechRecognition;
    FakeSpeechRecognition.error = 'not-allowed';
    await expect(ia.escuchar()).rejects.toThrow(/Permiso de micrófono/);
  });
});
