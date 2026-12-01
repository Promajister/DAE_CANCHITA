import { test, expect } from '@playwright/test';
import { abrirSemana, ingresar, irA, reservarBloque, salir } from './helpers';

test.describe('Flujo principal de reserva', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
  });

  test('RF-02 a RF-04: desde el catalogo se solicita un bloque y queda Pendiente', async ({ page }) => {
    await irA(page, 'Reservar');
    await page.getByText('Reservar Ahora').first().click();
    await expect(page).toHaveURL(/\/estudiante\/disponibilidad/);
    await abrirSemana(page, 2);
    const { id } = await reservarBloque(page);
    await irA(page, 'Mis Reservas');
    const item = page.locator('button.item', { hasText: id });
    await expect(item).toBeVisible();
    await expect(item).toContainText('Pendiente');
  });

  test('RF-07: el administrador aprueba la solicitud y el estudiante la ve activa', async ({ page }) => {
    await irA(page, 'Disponibilidad');
    await abrirSemana(page, 2);
    const { id } = await reservarBloque(page);
    await salir(page);

    await ingresar(page, 'admin');
    await irA(page, 'Solicitudes');
    await page.getByPlaceholder('Buscar alumno, RUT o ID').fill(id);
    const fila = page.locator('tbody tr', { hasText: id });
    await expect(fila).toContainText('Pendiente');
    await fila.getByRole('button', { name: 'Aprobar' }).click();
    await salir(page);

    await ingresar(page, 'estudiante');
    await irA(page, 'Mis Reservas');
    await expect(page.locator('button.item', { hasText: id })).toContainText('Activa');
  });
});
