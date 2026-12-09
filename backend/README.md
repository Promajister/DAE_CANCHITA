# DAE Canchita — API (NestJS)

Backend REST del sistema de reservas de recintos deportivos de la UTA. Es un proyecto
independiente del frontend Angular (carpeta raíz) y expone toda la lógica de negocio de la página:
autenticación, recintos, reservas, talleres, incidencias clasificadas con IA, eventos y métricas.

| Capa | Tecnología |
|---|---|
| Framework | NestJS 12 (módulos, controladores, servicios, guards) |
| Persistencia | TypeORM + SQLite (`sql.js`, WebAssembly: no requiere instalar una BD) |
| Seguridad | JWT (`@nestjs/jwt`), contraseñas con `bcryptjs`, guards globales por rol |
| Validación | `class-validator` + `ValidationPipe` (mensajes en español) |
| Documentación | OpenAPI / Swagger en `/api/docs` |
| IA | Clasificador Naive Bayes de incidencias + NLU de reservas (mismos modelos que el frontend) |
| Pruebas | Vitest (unitarias) + Supertest (end-to-end) |

## Ejecutar

Requisitos: Node 22 o superior.

```powershell
cd backend
npm install
npm run start:dev
```

- API: http://localhost:3000/api
- Swagger (probar los endpoints desde el navegador): http://localhost:3000/api/docs

La primera vez se crea `data/dae-canchita.sqlite` con datos de demostración. Para volver a
empezar desde cero: `npm run db:reset`.

### Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador DAE | `admin@uta.cl` | `clave1234` |
| Estudiante | `pedro.porro@alumnos.uta.cl` | `clave1234` |

En Swagger: ejecuta `POST /api/auth/login`, copia el `token`, presiona **Authorize** y pégalo.

### Variables de entorno

Copia `.env.example` a `.env` si necesitas cambiar algo (puerto, ruta de la BD, secreto JWT, CORS).

## Pruebas

```powershell
npm test            # unitarias: reglas de reserva, talleres e IA
npm run test:e2e    # end-to-end: levanta la API completa sobre una BD en memoria
npm run test:cov    # cobertura
```

## Endpoints principales

Todas las rutas llevan el prefijo `/api` y requieren `Authorization: Bearer <token>`, salvo las marcadas como públicas.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/auth/login` | público | Inicia sesión (opcional `rol` para validar el tipo de cuenta) |
| POST | `/auth/registro` | público | Registro de estudiante con correo `@alumnos.uta.cl` |
| GET | `/auth/perfil` | todos | Usuario autenticado |
| GET | `/salud` | público | Estado del servicio |
| GET | `/recintos`, `/recintos/:id` | todos | Recintos deportivos |
| POST · PATCH | `/recintos`, `/recintos/:id`, `/recintos/:id/estado` | admin | Gestión de recintos |
| GET · POST · DELETE | `/bloqueos` | admin (GET todos) | Bloques cerrados por mantención |
| GET | `/reservas/ocupacion?desde=&hasta=` | todos | Bloques ocupados sin datos personales (grilla del estudiante) |
| GET | `/recintos/:id/disponibilidad?desde=` | todos | Grilla semanal: libre, reservado, mantenimiento, pasado, mireserva |
| GET | `/reservas` | todos | Admin: todas (filtros `estado`, `recintoId`, `fecha`, `q`). Estudiante: las propias |
| POST | `/reservas` | estudiante | Solicita un bloque (queda Pendiente) |
| PATCH | `/reservas/:id/cancelar` | estudiante | Cancela su reserva |
| PATCH | `/reservas/:id/aprobar` · `/rechazar` · `/reactivar` | admin | Gestión de solicitudes |
| GET | `/reservas/uso-semanal` | estudiante | Horas usadas en la semana y límite |
| GET | `/talleres`, `/talleres/mios`, `/talleres/:id` | todos | Talleres con cupos libres |
| POST · DELETE | `/talleres/:id/inscripcion` | estudiante | Inscribirse / retirarse |
| POST · PUT | `/talleres`, `/talleres/:id` | admin | Crear / editar taller y secciones |
| GET | `/talleres/:id/alumnos` | admin | Nómina |
| GET · POST | `/incidencias` | todos / estudiante | Reportes; al crear, el servidor los clasifica con IA |
| PATCH | `/incidencias/:id/estado` · `/clasificacion` | admin | Avanza el estado / corrige a la IA |
| GET · POST · PATCH · DELETE | `/eventos` | todos / admin | Eventos deportivos |
| POST | `/eventos/:id/interes` | estudiante | Marca o desmarca "me interesa" |
| GET | `/metricas` | admin | Indicadores del panel (uso, reservas por día y recinto, incidencias) |
| POST | `/ia/clasificar`, `/ia/interpretar` | todos | Clasificador de incidencias y NLU de reservas |
| GET | `/ia/metricas` | admin | Exactitud y matriz de confusión del modelo |

## Reglas de negocio (RF-05)

Al solicitar una reserva el servidor verifica, en orden:

1. El recinto existe y está **Disponible**.
2. El bloque es futuro, entre las 08:00 y las 22:00, y dentro de las próximas 4 semanas.
3. El bloque no está cerrado por mantención.
4. Nadie más tiene una reserva activa (Pendiente o Confirmada) en ese bloque.
5. El estudiante no tiene otra reserva a la misma hora.
6. El estudiante no supera **6 horas semanales**.

Las reservas vencidas se cierran solas: Confirmada → Finalizada y Pendiente → Cancelada ("No fue aprobada a tiempo").

## Estructura

```
src/
  auth/          login, registro, JWT y guards de rol
  comun/         tipos, fechas y decoradores (@Publico, @Roles, @UsuarioActual)
  recintos/      recintos y bloqueos
  reservas/      reglas de reserva, aprobación y grilla de disponibilidad
  talleres/      secciones, cupos e inscripciones
  incidencias/   reportes con clasificación IA e historial
  eventos/       eventos e intereses
  metricas/      indicadores del panel admin
  ia/            Naive Bayes, dataset y NLU
  seed/          datos de demostración
  entidades.ts   modelo de datos (TypeORM)
test/            pruebas end-to-end
```

## Uso desde el frontend

El frontend Angular (carpeta raiz) consume esta API: `ng serve` apunta a `http://localhost:3000/api`
(ver `src/environments/environment.ts`). El login valida contra `/auth/login`, guarda el JWT y todas las
pantallas leen y escriben aqui. Las pruebas Playwright levantan esta API con `E2E=true`, lo que habilita
`POST /api/pruebas/reiniciar` para dejar la base en su estado inicial antes de cada prueba.
