import { test as base, expect } from '@playwright/test';

/**
 * Antes de cada prueba se reinicia la base de datos del backend (endpoint disponible solo con E2E=true),
 * asi cada caso parte de los mismos datos de demostracion y no depende de lo que hizo otro.
 */
export const test = base.extend<{ datosLimpios: void }>({
  datosLimpios: [
    async ({ request }, usar) => {
      const r = await request.post('http://localhost:3000/api/pruebas/reiniciar');
      expect(r.status(), 'El backend debe correr con E2E=true').toBe(204);
      await usar();
    },
    { auto: true },
  ],
});

export { expect };
export type { Page } from '@playwright/test';
