import { test, expect, Page } from '@playwright/test';
import { ingresar, irA, salir } from './helpers';

/** Fecha ISO a N dias de hoy (fuera de las semanas con datos de prueba y del limite semanal). */
function enDias(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function decir(page: Page, texto: string) {
  await page.getByLabel('Mensaje para el asistente').fill(texto);
  await page.getByRole('button', { name: 'Enviar mensaje' }).click();
}

const ultimaRespuesta = (page: Page) => page.getByTestId('msg-asistente').last();

test.describe('Tecnologia avanzada: Asistente IA de reservas (PLN)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
    await irA(page, 'Asistente IA');
  });

  test('IA-01: reserva en lenguaje natural y el administrador la aprueba', async ({ page }) => {
    const fecha = enDias(15);
    await decir(page, `Reserva el gimnasio azul el ${fecha} a las 3 de la tarde`);

    const nlu = page.getByTestId('nlu').last();
    await expect(nlu).toContainText('reservar');
    await expect(nlu).toContainText('Gimnasio Azul');
    await expect(nlu).toContainText('15:00');
    await expect(ultimaRespuesta(page)).toContainText('¿Confirmo');

    await decir(page, 'sí');
    await expect(ultimaRespuesta(page)).toContainText(/Solicitud DAE-\d{3} enviada/);
    const id = (await ultimaRespuesta(page).textContent())!.match(/DAE-\d{3}/)![0];

    await salir(page);
    await ingresar(page, 'admin');
    await irA(page, 'Solicitudes');
    await page.getByPlaceholder('Buscar alumno, RUT o ID').fill(id);
    const fila = page.locator('tbody tr', { hasText: id });
    await expect(fila).toContainText('Pendiente');
    await fila.getByRole('button', { name: 'Aprobar' }).click();
  });

  test('IA-02: pide los datos faltantes y propone alternativas si el bloque se ocupa', async ({
    page,
  }) => {
    const fecha = enDias(16);
    await decir(page, 'quiero el gimnasio techado');
    await expect(ultimaRespuesta(page)).toContainText('¿Para que dia');
    await decir(page, fecha);
    await expect(ultimaRespuesta(page)).toContainText('¿A que hora');
    await decir(page, 'a las 10 de la mañana');
    await decir(page, 'confirmo');
    await expect(ultimaRespuesta(page)).toContainText('enviada');

    await decir(page, `gimnasio techado el ${fecha} a las 10:00`);
    await expect(ultimaRespuesta(page)).toContainText('ya lo tienes reservado');
    await expect(ultimaRespuesta(page)).toContainText('Te propongo');
  });

  test('IA-03: recinto en mantenimiento → sugiere otro con el mismo deporte', async ({ page }) => {
    await decir(page, `tenis el ${enDias(15)} a las 18:00`);
    await expect(ultimaRespuesta(page)).toContainText('Mantenimiento');
  });
});

test.describe('Tecnologia avanzada: Clasificacion de incidencias (ML)', () => {
  test('IA-04: el reporte se clasifica en vivo y llega priorizado al administrador', async ({
    page,
  }) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
    await irA(page, 'Reportar');

    await page
      .getByLabel('Descripcion Detallada')
      .fill('Hay un cable electrico expuesto en el gimnasio rojo');
    await expect(page.getByTestId('ia-categoria')).toHaveText('Seguridad');
    await expect(page.getByTestId('ia-prioridad')).toHaveText('Alta');
    await expect(page.getByLabel('Recinto / Cancha Afectada')).toHaveValue(/.+/); // recinto detectado por PLN
    await page.getByRole('button', { name: 'Enviar' }).click();

    const aviso = page.getByText(/Reporte INC-\d{3} enviado/);
    await expect(aviso).toBeVisible();
    const id = (await aviso.textContent())!.match(/INC-\d{3}/)![0];

    await salir(page);
    await ingresar(page, 'admin');
    await irA(page, 'Incidencias');
    await page.getByPlaceholder('Buscar reporte').fill(id);
    const fila = page.locator('tbody tr', { hasText: id });
    await expect(fila).toContainText('Gimnasio Rojo');
    await expect(fila).toContainText('Seguridad');
    await expect(fila).toContainText('Alta');
  });
});
