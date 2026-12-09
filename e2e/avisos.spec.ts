import { test, expect } from './base';
import { abrirSemana, ingresar, irA, reservarBloque, salir } from './helpers';

test.describe('Avisos por correo', () => {
  test('al aprobar una reserva el alumno recibe el correo en su bandeja', async ({ page }) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
    await irA(page, 'Disponibilidad');
    await abrirSemana(page, 2);
    const { id } = await reservarBloque(page);
    await salir(page);

    await ingresar(page, 'admin');
    await irA(page, 'Solicitudes');
    await page.getByPlaceholder('Buscar alumno, RUT o ID').fill(id);
    await page.locator('tbody tr', { hasText: id }).getByRole('button', { name: 'Aprobar' }).click();
    await salir(page);

    await ingresar(page, 'estudiante');
    await page.goto('/estudiante/perfil?tab=config');
    const bandeja = page.getByRole('region', { name: 'Correos enviados' });
    await bandeja.getByRole('button', { name: new RegExp(`Reserva ${id} aprobada`) }).click();
    await expect(bandeja.getByText('fue APROBADA por la DAE')).toBeVisible();
  });

  test('las preferencias se guardan en el servidor', async ({ page }) => {
    await page.goto('/');
    await ingresar(page, 'estudiante');
    await page.goto('/estudiante/perfil?tab=config');
    const resumen = page.getByLabel('Resumen semanal');
    await expect(resumen).not.toBeChecked();
    await resumen.check();
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('Preferencias guardadas')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Resumen semanal')).toBeChecked();
  });
});
