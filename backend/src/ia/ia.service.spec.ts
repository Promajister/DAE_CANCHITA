import { DataSource } from 'typeorm';
import { hoy, iso, sumarDias } from '../comun/fechas.js';
import { ENTIDADES, Recinto } from '../entidades.js';
import { IaService } from './ia.service.js';

describe('IaService', () => {
  let db: DataSource;
  let ia: IaService;

  beforeAll(async () => {
    db = await new DataSource({ type: 'sqljs', entities: ENTIDADES, synchronize: true }).initialize();
    await db.getRepository(Recinto).save([
      { id: 3, nombre: 'Gimnasio Azul', tipo: 'Gimnasio Interior', deportes: ['Voleibol', 'Baloncesto', 'Yoga'], capacidad: 40, estado: 'Disponible', img: '', ubicacion: '' },
      { id: 5, nombre: 'Canchas Multiuso', tipo: 'Cancha Exterior', deportes: ['Futbol', 'Handball'], capacidad: 14, estado: 'Disponible', img: '', ubicacion: '' },
    ]);
    ia = new IaService(db.getRepository(Recinto));
  });

  afterAll(() => db.destroy());

  it.each([
    ['El foco del sector norte no enciende y la cancha queda oscura', 'Iluminacion'],
    ['Hay basura y botellas tiradas en las graderias', 'Limpieza'],
    ['Faltan balones y la red de voleibol esta rota', 'Equipamiento'],
  ])('clasifica "%s" como %s', (texto, categoria) => {
    expect(ia.clasificar(texto).categoria).toBe(categoria);
  });

  it('eleva a prioridad Alta los reportes con riesgo para las personas', () => {
    const r = ia.clasificar('Un alumno se cayo y esta sangrando, el piso tiene vidrio');
    expect(r.prioridad).toBe('Alta');
    expect(r.confianza).toBeGreaterThan(0);
  });

  it('interpreta una frase de reserva usando los recintos de la BD', async () => {
    const r = await ia.interpretar('quiero reservar el gimnasio azul manana a las 7 de la tarde');
    expect(r).toMatchObject({ intencion: 'reservar', recintoId: 3, fecha: iso(sumarDias(hoy(), 1)), hora: 19 });
  });

  it('reporta metricas del modelo con exactitud sobre el 80%', () => {
    const m = ia.metricas();
    expect(m.ejemplosPrueba).toBeGreaterThan(0);
    expect(m.exactitudCategoria).toBeGreaterThanOrEqual(0.8);
  });
});
