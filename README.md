# DAE_CANCHITA

Sistema de gestion de recintos deportivos de la UTA de **Campus Code Solutions** (reservas, talleres, incidencias y metricas), con vistas para Administrador DAE y Estudiante. Frontend en Angular y backend en NestJS ([`backend/`](backend/README.md)).

La app tiene dos modos:

| Modo | Comando | Datos |
|---|---|---|
| Prototipo | `npm start` | Simulados en memoria, no necesita backend (lo usan las pruebas) |
| Conectado | `npm run start:api` | Reales, desde la API NestJS con login JWT y base de datos SQLite |

## Modo conectado (frontend + backend)

En dos terminales:

```bash
cd backend
npm install
npm run start:dev      # API en http://localhost:3000/api
```

```bash
npm install
npm run start:api      # app en http://localhost:4200, conectada a la API
```

Cuentas: `pedro.porro@alumnos.uta.cl` (estudiante) y `admin@uta.cl` (marcar **Administrador DAE**), ambas con clave `clave1234`.
Las reservas, aprobaciones, inscripciones, incidencias y eventos quedan guardados en `backend/data/dae-canchita.sqlite`.

## Como correrlo (modo prototipo)

Requiere Node.js 22.22.3+ o 24.15+.

```bash
npm install
ng serve
```

Abrir `http://localhost:4200/`.

## Acceso de prueba (modo prototipo)

- Cualquier correo valido y una contraseña de 4 o mas caracteres.
- Con el check **Administrador DAE** se entra al panel de admin; sin el check, a la vista de estudiante.
- Cerrar sesion desde el menu del avatar (arriba a la derecha).

## Flujo principal

Estudiante: Reservar -> Reservar Ahora -> Disponibilidad (clic en un bloque verde) -> Confirmar -> Mis Reservas (queda Pendiente).
Admin: Solicitudes -> Aprobar -> la reserva del estudiante pasa a Confirmada.

## Tecnologia avanzada (IA)

- **Asistente IA** (pestaña del estudiante): reserva escribiendo o dictando por voz en lenguaje natural, por ejemplo *"pichanga el viernes a las 6 de la tarde"*. Pregunta lo que falta, respeta las reglas de reserva y propone horas alternativas.
- **Clasificacion de incidencias**: al reportar, un modelo Naive Bayes sugiere categoria y prioridad en vivo; el admin ve la cola ordenada por urgencia.
- La voz necesita Chrome o Edge. Detalles y metricas en [docs/tecnologia-ia.md](docs/tecnologia-ia.md).

## Backend (NestJS)

La carpeta [`backend/`](backend/README.md) es una API REST independiente hecha con NestJS + TypeORM + SQLite:
login con JWT y roles, recintos, reservas con todas las reglas de negocio, talleres, incidencias clasificadas
con IA en el servidor, eventos y metricas. Documentacion interactiva en Swagger.

```bash
cd backend
npm install
npm run start:dev   # http://localhost:3000/api  ·  Swagger: http://localhost:3000/api/docs
npm test            # unitarias
npm run test:e2e    # end-to-end con Supertest
```

## Pruebas

```bash
npm run test:ci                  # unitarias (Vitest) + cobertura
npx playwright install chromium  # solo la primera vez
npm run e2e                      # end-to-end (Playwright), levanta la app sola
npm run e2e:reporte              # abre el reporte HTML
```

## Estructura

```
src/app/
  core/       servicios (datos, sesion, avisos), guard por rol y utilidades de fechas
  core/ia/    PLN del asistente, clasificador Naive Bayes de incidencias y voz
  shared/     header, pestañas, modal, toast, iconos, graficos, badges, modelos y datos simulados
  layouts/    layout admin y layout estudiante
  pages/      login, admin/*, estudiante/*, perfil
public/img/   logo UTA y fotos de recintos
```

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
