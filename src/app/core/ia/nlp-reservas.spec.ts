import { RECINTOS } from '../../shared/mock-data';
import {
  detectarIntencion,
  extraerDeporte,
  extraerFecha,
  extraerHora,
  extraerRecinto,
  interpretar,
} from './nlp-reservas';
import { levenshtein, normalizar, tokenizar } from './texto';

// Miercoles 25 de noviembre de 2026 (fecha fija para pruebas deterministas)
const HOY = new Date(2026, 10, 25);
const id = (nombre: string) => RECINTOS.find((r) => r.nombre === nombre)!.id;

describe('PLN · utilidades de texto', () => {
  it('normaliza tildes, mayusculas y signos', () => {
    expect(normalizar('¿Está LIBRE la Cancha de Fútbol?')).toBe('esta libre la cancha de futbol');
  });

  it('tokeniza eliminando stopwords y aplicando stemming', () => {
    const t = tokenizar('Los focos de la cancha no encienden');
    expect(t).not.toContain('los');
    expect(t).toContain('foco');
  });

  it('calcula la distancia de Levenshtein', () => {
    expect(levenshtein('gimnasio', 'gimnacio')).toBe(1);
    expect(levenshtein('', 'abc')).toBe(3);
  });
});

describe('PLN · deteccion de intencion', () => {
  it.each([
    ['Quiero reservar la cancha de tenis', 'reservar'],
    ['¿Que horas hay libres en el gimnasio?', 'disponibilidad'],
    ['mis reservas', 'mis_reservas'],
    ['hola', 'saludo'],
    ['ayuda', 'ayuda'],
    ['blablabla', 'desconocida'],
  ])('"%s" → %s', (frase, esperada) => {
    expect(detectarIntencion(frase).intencion).toBe(esperada);
  });
});

describe('PLN · extraccion de deporte y recinto', () => {
  it.each([
    ['una pichanga', 'Futbol'],
    ['jugar basket', 'Baloncesto'],
    ['voley con amigos', 'Voleibol'],
    ['baloncestto', 'Baloncesto'], // error de dictado
  ])('deporte de "%s" → %s', (frase, deporte) => {
    expect(extraerDeporte(frase)).toBe(deporte);
  });

  it.each([
    ['el gimnasio azul', 'Gimnasio Azul'],
    ['gimnacio rojo', 'Gimnasio Rojo'], // error de tipeo
    ['el techado', 'Gimnasio Techado'],
    ['canchas multiuso', 'Canchas Multiuso'],
    ['cancha de tenis', 'Cancha de Tenis'],
    ['una pichanga', 'Cancha Futbol 11v11'], // por deporte
    ['yoga', 'Gimnasio Azul'],
  ])('recinto de "%s" → %s', (frase, nombre) => {
    expect(extraerRecinto(frase, RECINTOS)).toBe(id(nombre));
  });

  it('prefiere el gimnasio que ofrece el deporte pedido', () => {
    expect(extraerRecinto('crossfit en el gimnasio', RECINTOS)).toBe(id('Gimnasio Rojo'));
  });

  it('devuelve undefined si no hay recinto ni deporte', () => {
    expect(extraerRecinto('quiero reservar algo', RECINTOS)).toBeUndefined();
  });
});

describe('PLN · extraccion de fecha', () => {
  it.each([
    ['hoy en la tarde', '2026-11-25'],
    ['mañana', '2026-11-26'],
    ['pasado mañana', '2026-11-27'],
    ['el viernes', '2026-11-27'],
    ['el lunes', '2026-11-30'],
    ['el miércoles', '2026-11-25'],
    ['el próximo miércoles', '2026-12-02'],
    ['el 15/12', '2026-12-15'],
    ['el 3 de enero', '2027-01-03'],
    ['2026-12-24', '2026-12-24'],
  ])('"%s" → %s', (frase, fecha) => {
    expect(extraerFecha(frase, HOY)).toBe(fecha);
  });

  it('no confunde "de la mañana" (hora) con el dia de mañana', () => {
    expect(extraerFecha('a las 10 de la mañana', HOY)).toBeUndefined();
  });
});

describe('PLN · extraccion de hora', () => {
  it.each([
    ['a las 18:00', 18],
    ['a las 6 de la tarde', 18],
    ['a las 10 de la mañana', 10],
    ['7pm', 19],
    ['a las 20 hrs', 20],
    ['a las 7', 19],
    ['a la una', 13],
    ['al mediodía', 12],
  ])('"%s" → %i', (frase, hora) => {
    expect(extraerHora(frase).hora).toBe(hora);
  });

  it('marca horas fuera del horario de bloques', () => {
    expect(extraerHora('a las 23:00').fueraDeRango).toBe(true);
    expect(extraerHora('a las 22:00').fueraDeRango).toBe(false);
  });

  it('devuelve vacio si no hay hora', () => {
    expect(extraerHora('mañana')).toEqual({});
  });
});

describe('PLN · pipeline completo', () => {
  it('interpreta una frase completa de reserva', () => {
    const r = interpretar('Reserva una pichanga mañana a las 6 de la tarde', RECINTOS, HOY);
    expect(r).toMatchObject({
      intencion: 'reservar',
      recintoId: 1,
      deporte: 'Futbol',
      fecha: '2026-11-26',
      hora: 18,
    });
    expect(r.confianza).toBeGreaterThan(0.8);
  });

  it('infiere reservar solo con entidades', () => {
    expect(interpretar('gimnasio rojo el viernes a las 5', RECINTOS, HOY).intencion).toBe(
      'reservar',
    );
  });

  it('prioriza disponibilidad cuando se pregunta si esta libre', () => {
    expect(
      interpretar('quiero saber si esta libre el techado mañana', RECINTOS, HOY).intencion,
    ).toBe('disponibilidad');
  });

  it('confianza 0 cuando no se entiende', () => {
    expect(interpretar('asdf qwerty', RECINTOS, HOY).confianza).toBe(0);
  });
});
