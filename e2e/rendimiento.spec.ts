import { test, expect } from '@playwright/test';
import { ingresar, irA } from './helpers';

const vistas: Record<string, string> = {
  Reservar: 'Reserva de Recinto',
  Disponibilidad: 'Visualizacion de Disponibilidad Semanal',
  'Mis Reservas': 'Mis Reservas',
  Talleres: 'Talleres Deportivos DAE',
  Reportar: 'Reporte de Incidencias',
  Eventos: 'Proximos Eventos',
  'Mi Uso': 'Uso Semanal/Mensual',
};

test.describe('RNF-05 Tiempo de carga de las vistas', () => {
  test('cada vista del estudiante carga en menos de 2 segundos', async ({ page }, info) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
    const tiempos: Record<string, number> = {};
    for (const [v, titulo] of Object.entries(vistas)) {
      const t0 = Date.now();
      await irA(page, v);
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
      tiempos[v] = Date.now() - t0;
    }
    await info.attach('tiempos-ms', { body: JSON.stringify(tiempos, null, 2), contentType: 'application/json' });
    for (const [v, ms] of Object.entries(tiempos)) expect(ms, v).toBeLessThan(2000);
  });
});
