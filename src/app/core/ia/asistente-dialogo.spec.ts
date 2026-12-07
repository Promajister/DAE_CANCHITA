import { RECINTOS } from '../../shared/mock-data';
import { EstadoCelda } from '../../shared/models';
import { DialogoReservas, PuertoReservas } from './asistente-dialogo';

const HOY = new Date(2026, 10, 25); // miercoles

function crearPuerto(ocupados: Record<string, EstadoCelda> = {}, rechazo = '') {
  const creadas: { recintoId: number; fecha: string; hora: number }[] = [];
  const puerto: PuertoReservas = {
    recintos: () => RECINTOS,
    estadoBloque: (r, f, h) => ocupados[`${r}|${f}|${h}`] ?? 'libre',
    motivoRechazo: () => rechazo,
    crearReserva: (recintoId, fecha, hora) => {
      creadas.push({ recintoId, fecha, hora });
      return `DAE-${String(100 + creadas.length)}`;
    },
    misReservas: () => creadas.map((c, i) => ({ id: `DAE-${101 + i}`, ...c, estado: 'Pendiente' })),
  };
  return { puerto, creadas };
}

describe('Asistente · gestor de dialogo', () => {
  it('crea una solicitud en dos turnos con confirmacion', () => {
    const { puerto, creadas } = crearPuerto();
    const d = new DialogoReservas(puerto, () => HOY);
    expect(d.procesar('Reserva el gimnasio azul el viernes a las 5').texto).toContain('¿Confirmo');
    const r = d.procesar('sí');
    expect(r.reservaCreada).toBe('DAE-101');
    expect(creadas[0]).toEqual({ recintoId: 3, fecha: '2026-11-27', hora: 17 });
  });

  it('completa datos faltantes a lo largo de la conversacion (slot filling)', () => {
    const { puerto } = crearPuerto();
    const d = new DialogoReservas(puerto, () => HOY);
    expect(d.procesar('quiero reservar').texto).toContain('¿Que recinto');
    expect(d.procesar('el gimnasio techado').texto).toContain('¿Para que dia');
    expect(d.procesar('mañana').texto).toContain('¿A que hora');
    expect(d.procesar('a las 10 de la mañana').texto).toContain('¿Confirmo');
    expect(d.borrador).toEqual({ recintoId: 4, fecha: '2026-11-26', hora: 10 });
  });

  it('propone horas alternativas si el bloque esta ocupado', () => {
    const { puerto } = crearPuerto({ '1|2026-11-26|18': 'reservado' });
    const d = new DialogoReservas(puerto, () => HOY);
    const r = d.procesar('pichanga mañana a las 6 de la tarde');
    expect(r.texto).toContain('ya esta ocupado');
    expect(r.sugerencias).toEqual(['A las 17:00', 'A las 19:00', 'A las 16:00']);
  });

  it('distingue un bloque que el estudiante ya reservo', () => {
    const { puerto } = crearPuerto({ '3|2026-11-26|10': 'mireserva' });
    const d = new DialogoReservas(puerto, () => HOY);
    expect(d.procesar('gimnasio azul mañana a las 10:00').texto).toContain(
      'ya lo tienes reservado',
    );
  });

  it('avisa si el recinto esta en mantenimiento y sugiere otro del mismo deporte', () => {
    const { puerto } = crearPuerto();
    const d = new DialogoReservas(puerto, () => HOY);
    const r = d.procesar('tenis mañana a las 10:00');
    expect(r.texto).toContain('Mantenimiento');
    expect(d.borrador.recintoId).toBeUndefined();
  });

  it('respeta las reglas del estudiante (limite semanal / choque)', () => {
    const { puerto, creadas } = crearPuerto({}, 'Llegaste al limite de 6 horas semanales.');
    const d = new DialogoReservas(puerto, () => HOY);
    expect(d.procesar('gimnasio rojo mañana a las 10:00').texto).toContain('limite');
    expect(creadas).toHaveLength(0);
  });

  it('rechaza horas fuera de rango y fechas pasadas', () => {
    const { puerto } = crearPuerto();
    const d = new DialogoReservas(puerto, () => HOY);
    expect(d.procesar('gimnasio azul mañana a las 23:00').texto).toContain('08:00 a 22:00');
    d.reiniciar();
    expect(d.procesar('gimnasio azul el 2026-11-01 a las 10:00').texto).toContain('ya paso');
  });

  it('permite cancelar en la confirmacion', () => {
    const { puerto, creadas } = crearPuerto();
    const d = new DialogoReservas(puerto, () => HOY);
    d.procesar('gimnasio azul mañana a las 9 de la mañana');
    expect(d.procesar('no').texto).toContain('no envie');
    expect(creadas).toHaveLength(0);
  });

  it('informa disponibilidad del recinto', () => {
    const { puerto } = crearPuerto({ '3|2026-11-25|8': 'reservado' });
    const d = new DialogoReservas(puerto, () => HOY);
    const r = d.procesar('¿Que horas hay libres en el gimnasio azul hoy?');
    expect(r.texto).toContain('09:00');
    expect(r.texto).not.toContain('08:00');
  });

  it('lista mis reservas, responde saludo, ayuda y mensajes no entendidos', () => {
    const { puerto } = crearPuerto();
    const d = new DialogoReservas(puerto, () => HOY);
    expect(d.procesar('mis reservas').texto).toContain('Aun no tienes');
    expect(d.procesar('hola').texto).toContain('asistente');
    expect(d.procesar('ayuda').texto).toContain('Puedo');
    expect(d.procesar('asdf').texto).toContain('No entendi');
  });

  it('maneja errores al crear la reserva', () => {
    const { puerto } = crearPuerto();
    puerto.crearReserva = () => {
      throw new Error('conflicto');
    };
    const d = new DialogoReservas(puerto, () => HOY);
    d.procesar('gimnasio azul mañana a las 10:00');
    expect(d.procesar('confirmo').texto).toContain('No pude crear la reserva: conflicto');
  });
});
