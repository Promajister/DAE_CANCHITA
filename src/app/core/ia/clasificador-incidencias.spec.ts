import { ClasificadorIncidencias, NaiveBayes, evaluar } from './clasificador-incidencias';
import { DATASET_INCIDENCIAS, DATASET_PRUEBA } from './dataset-incidencias';

describe('IA · Naive Bayes genérico', () => {
  const nb = new NaiveBayes<'deporte' | 'comida'>().entrenar([
    { texto: 'pelota cancha gol', clase: 'deporte' },
    { texto: 'arco gol partido', clase: 'deporte' },
    { texto: 'pizza queso tomate', clase: 'comida' },
    { texto: 'pan queso jamon', clase: 'comida' },
  ]);

  it('predice la clase correcta y probabilidades que suman 1', () => {
    const r = nb.predecir('gol en la cancha');
    expect(r.clase).toBe('deporte');
    const suma = Object.values(r.probabilidades).reduce((a, b) => a + b, 0);
    expect(suma).toBeCloseTo(1, 2);
  });

  it('entrega palabras clave explicativas', () => {
    expect(nb.predecir('queso y pizza').claves.length).toBeGreaterThan(0);
  });

  it('con texto desconocido usa la probabilidad a priori', () => {
    expect(nb.predecir('xyz').tokensConocidos).toBe(0);
  });
});

describe('IA · Clasificador de incidencias', () => {
  const clf = new ClasificadorIncidencias();

  it.each([
    ['Los focos de la cancha están apagados y no se ve nada', 'Iluminacion'],
    ['La malla del arco está rota', 'Equipamiento'],
    ['Hay mucha basura y botellas en las graderías', 'Limpieza'],
    ['Hay una gotera grande en el techo', 'Infraestructura'],
    ['Me robaron las zapatillas del casillero', 'Seguridad'],
  ])('"%s" → %s', (texto, categoria) => {
    expect(clf.clasificar(texto).categoria).toBe(categoria);
  });

  it('eleva a prioridad Alta los riesgos para las personas (regla de seguridad)', () => {
    const r = clf.clasificar('Un alumno quedó herido por un fierro suelto');
    expect(r.prioridad).toBe('Alta');
    expect(clf.clasificar('cable eléctrico pelado').prioridad).toBe('Alta');
  });

  it('marca como insuficiente un texto sin vocabulario conocido', () => {
    expect(clf.clasificar('zzz qqq').suficiente).toBe(false);
  });

  it('la confianza es una probabilidad válida', () => {
    const r = clf.clasificar('ampolleta quemada');
    expect(r.confianza).toBeGreaterThan(0);
    expect(r.confianza).toBeLessThanOrEqual(1);
  });

  it('MÉTRICA: exactitud ≥ 85 % en categoría y prioridad sobre el set de prueba', () => {
    const m = evaluar(clf, DATASET_PRUEBA);
    // Se imprime para incluir en el informe técnico
    console.info(
      `[METRICAS IA] n_entrenamiento=${DATASET_INCIDENCIAS.length} n_prueba=${DATASET_PRUEBA.length} ` +
        `exactitud_categoria=${(m.exactitudCategoria * 100).toFixed(1)}% ` +
        `exactitud_prioridad=${(m.exactitudPrioridad * 100).toFixed(1)}%`,
    );
    console.info('[METRICAS IA] matriz_confusion=' + JSON.stringify(m.confusion));
    expect(m.exactitudCategoria).toBeGreaterThanOrEqual(0.85);
    expect(m.exactitudPrioridad).toBeGreaterThanOrEqual(0.85);
  });
});
