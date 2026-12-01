import { test, expect } from '@playwright/test';
import { abrirSemana, bloquesLibres, ingresar, irA, reservarBloque } from './helpers';

test.describe('RF-05 Reglas de reserva', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
    await irA(page, 'Disponibilidad');
    await abrirSemana(page, 2);
  });

  test('no permite superar el limite de 6 horas semanales', async ({ page }) => {
    for (let i = 0; i < 6; i++) await reservarBloque(page);
    await expect(page.getByText('6/6')).toBeVisible();
    await bloquesLibres(page).first().click();
    await expect(page.getByText('Llegaste al limite de 6 horas semanales')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled();
  });

  test('no permite dos reservas a la misma hora en recintos distintos', async ({ page }) => {
    const { etiqueta } = await reservarBloque(page);
    await page.getByLabel('Seleccionar recinto').selectOption({ label: 'Gimnasio Azul (Gimnasio Interior)' });
    await page.locator(`button.celda[aria-label^="${etiqueta}:"]`).click();
    await expect(page.getByText(/Ya tienes una reserva en .* a esa misma hora/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled();
  });

  test('un recinto en mantenimiento no tiene bloques disponibles', async ({ page }) => {
    await page.getByLabel('Seleccionar recinto').selectOption({ index: 1 });
    await expect(page.getByText(/esta en mantenimiento/)).toBeVisible();
    await expect(bloquesLibres(page)).toHaveCount(0);
  });
});
