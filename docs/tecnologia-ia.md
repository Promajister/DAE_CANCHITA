# Tecnologia avanzada: Inteligencia Artificial

## Problema que resuelve
1. **Reservar tiene friccion**: hay que navegar catalogo → grilla → modal, y si el bloque esta ocupado se empieza de nuevo.
2. **Las incidencias llegan sin priorizar**: el personal DAE lee cada texto para decidir a quien derivarlo y que es urgente; un *cable electrico expuesto* puede quedar detras de *faltan balones*.

## Componentes

| Componente | Tecnica | Donde |
|---|---|---|
| Asistente de reservas en lenguaje natural | NLU: intencion por puntaje de palabras clave; entidades (recinto, deporte, fecha, hora) con expresiones regulares, sinonimos/jerga ("pichanga", "basket", "voley") y coincidencia difusa Levenshtein; gestor de dialogo con *slot filling*, confirmacion y horas alternativas | `src/app/core/ia/nlp-reservas.ts`, `asistente-dialogo.ts`, pagina `estudiante/asistente` |
| Dictado por voz | Web Speech API (`es-CL`) | `src/app/core/ia/ia.service.ts` |
| Clasificador de incidencias | Naive Bayes multinomial (suavizado de Laplace, stemming en espanol, softmax) + palabras determinantes (explicabilidad) + regla de seguridad que fuerza prioridad Alta ante riesgos para personas | `src/app/core/ia/clasificador-incidencias.ts`, `dataset-incidencias.ts` |

Integracion con el sistema:
- El asistente usa las **mismas reglas** que la grilla de disponibilidad (`DataService.grilla`, limite de 6 h semanales, choque de horario, recintos en mantenimiento) a traves de un *puerto* (`PuertoReservas`), por lo que el dialogo no depende de Angular y se prueba aislado.
- Al reportar, la IA sugiere **categoria y prioridad en vivo** y detecta el recinto mencionado; la clasificacion se guarda en la incidencia.
- En *Admin → Incidencias* la cola se ordena por estado y luego por prioridad IA, con filtro por categoria y contador de criticos. Los reportes antiguos sin clasificacion se clasifican al vuelo.

## Por que esta tecnica y no un LLM externo
- Corre 100 % en el navegador: sin costo de API ni envio de datos de estudiantes a terceros.
- Es **determinista**, por lo tanto **testeable** con pruebas unitarias y E2E.
- Es **explicable** (confianza + palabras clave) y el admin mantiene la decision final.
- El puerto `PuertoReservas` permite reemplazar el motor por un LLM en el futuro sin tocar la interfaz.

## Metricas

| Metrica | Valor |
|---|---|
| Exactitud de categoria (16 casos de prueba separados) | 93,75 % |
| Exactitud de prioridad | 93,75 % |
| Pruebas unitarias IA (`src/app/core/ia/*.spec.ts`) | 68 |
| Pruebas E2E IA (`e2e/ia.spec.ts`) | 4 |

La prueba `MÉTRICA` de `clasificador-incidencias.spec.ts` falla si la exactitud baja de 85 %. El conjunto de prueba se uso para diagnosticar el modelo (al inicio *Seguridad* tenia 0/3 aciertos y se agregaron ejemplos variados), asi que la cifra es optimista: con datos reales de la DAE conviene validacion cruzada.

## Como probarlo
- Estudiante → pestaña **Asistente IA** → escribir o dictar: *"pichanga el viernes a las 6 de la tarde"*, luego *"si"*.
- Estudiante → **Reportar** → escribir *"Hay un cable electrico expuesto en el gimnasio rojo"* y ver la clasificacion.
- Admin → **Incidencias**: columnas *Categoria IA* y *Prioridad*, filtro por categoria.
- La voz requiere Chrome o Edge y permiso de microfono.
