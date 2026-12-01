import { test, expect } from '@playwright/test';
import { ingresar } from './helpers';

test.describe('RNF-02 Control de acceso por rol', () => {
  test('sin sesion, una ruta protegida vuelve al login', async ({ page }) => {
    await page.goto('/estudiante/mis-reservas');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('button', { name: 'Acceder' })).toBeVisible();
  });

  test('un estudiante no puede abrir el panel de administrador', async ({ page }) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
    await page.goto('/admin/solicitudes');
    await expect(page).toHaveURL(/\/estudiante$/);
  });

  test('un administrador no puede abrir la vista de estudiante', async ({ page }) => {
    await page.goto('/');
    await ingresar(page, 'admin');
    await page.goto('/estudiante/disponibilidad');
    await expect(page).toHaveURL(/\/admin$/);
  });
});
