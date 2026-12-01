import { test, expect } from '@playwright/test';
import { ingresar } from './helpers';

test.describe('RF-01 Inicio de sesion', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('muestra errores cuando el formulario esta vacio', async ({ page }) => {
    await page.getByRole('button', { name: 'Acceder' }).click();
    await expect(page.getByText('Ingresa tu correo')).toBeVisible();
    await expect(page.getByText('Ingresa tu contraseña')).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test('rechaza un correo sin formato valido y una clave corta', async ({ page }) => {
    await page.getByLabel('Correo').fill('pedro.uta.cl');
    await page.getByLabel('Contraseña', { exact: true }).fill('123');
    await page.getByRole('button', { name: 'Acceder' }).click();
    await expect(page.getByText('El correo no tiene un formato valido')).toBeVisible();
    await expect(page.getByText('La contraseña debe tener al menos 4 caracteres')).toBeVisible();
  });

  test('un estudiante entra a su vista', async ({ page }) => {
    await ingresar(page, 'estudiante');
    await expect(page.getByText('Estudiante', { exact: true })).toBeVisible();
  });

  test('un administrador entra al panel DAE', async ({ page }) => {
    await ingresar(page, 'admin');
    await expect(page.getByText('Admin', { exact: true })).toBeVisible();
  });
});
