import { Page, expect } from '@playwright/test';

export async function ingresar(page: Page, rol: 'estudiante' | 'admin') {
  await page.getByLabel('Correo').fill(rol === 'admin' ? 'admin@uta.cl' : 'pedro.porro@alumnos.uta.cl');
  await page.getByLabel('Contraseña', { exact: true }).fill('clave1234');
  if (rol === 'admin') await page.getByLabel('Administrador DAE').check();
  await page.getByRole('button', { name: 'Acceder' }).click();
  await expect(page).toHaveURL(rol === 'admin' ? /\/admin$/ : /\/estudiante$/);
}

export async function salir(page: Page) {
  await page.getByRole('button', { name: 'Menu de usuario' }).click();
  await page.getByRole('button', { name: 'Cerrar sesion' }).click();
  await expect(page.getByRole('button', { name: 'Acceder' })).toBeVisible();
}

export async function irA(page: Page, pestana: string) {
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: pestana, exact: true }).click();
}

export async function abrirSemana(page: Page, semanasAdelante: number) {
  const rango = page.locator('.rango');
  await expect(rango).toBeVisible();
  for (let i = 0; i < semanasAdelante; i++) {
    const antes = (await rango.textContent())!.trim();
    await page.getByRole('button', { name: 'Semana siguiente' }).click();
    await expect(rango).not.toHaveText(antes);
  }
}

export function bloquesLibres(page: Page) {
  return page.locator('button.celda.libre');
}

export async function reservarBloque(page: Page, indice = 0): Promise<{ id: string; etiqueta: string }> {
  const celda = bloquesLibres(page).nth(indice);
  const etiqueta = ((await celda.getAttribute('aria-label')) ?? '').match(/^.*? \d{2}:\d{2} - \d{2}:\d{2}/)![0];
  await celda.click();
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  const exito = page.locator('.exito strong');
  await expect(exito).toHaveText(/DAE-\d{3}/);
  const id = (await exito.textContent())!.trim();
  await page.getByRole('button', { name: 'Seguir reservando' }).click();
  return { id, etiqueta };
}
