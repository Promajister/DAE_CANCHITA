import { desdeIso, fechaCorta, hora, iso, lunesDe, rangoHora, sumarDias, yaPaso } from './fechas';

describe('fechas', () => {
  it('convierte entre Date e ISO sin perder el dia', () => {
    const d = new Date(2026, 11, 10);
    expect(iso(d)).toBe('2026-12-10');
    expect(desdeIso('2026-12-10').getTime()).toBe(d.getTime());
  });

  it('suma dias cruzando meses y años', () => {
    expect(iso(sumarDias(new Date(2026, 11, 30), 3))).toBe('2027-01-02');
    expect(iso(sumarDias(new Date(2026, 2, 1), -1))).toBe('2026-02-28');
  });

  it('lunesDe devuelve el lunes de la misma semana', () => {
    expect(iso(lunesDe(new Date(2026, 11, 10)))).toBe('2026-12-07');
    expect(iso(lunesDe(new Date(2026, 11, 13)))).toBe('2026-12-07');
    expect(iso(lunesDe(new Date(2026, 11, 7)))).toBe('2026-12-07');
  });

  it('formatea horas y rangos de bloque', () => {
    expect(hora(8)).toBe('08:00');
    expect(rangoHora(21)).toBe('21:00 - 22:00');
    expect(fechaCorta('2026-12-10')).toBe('10/12/2026');
  });

  it('yaPaso distingue bloques pasados y futuros', () => {
    expect(yaPaso('2000-01-01', 10)).toBe(true);
    expect(yaPaso('2999-01-01', 10)).toBe(false);
  });
});
