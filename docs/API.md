# Contrato inicial API (propuesta)

REST JSON. `GET /api/health`, `GET /api/dictionary`, `GET /api/exercises`, `GET /api/exercises/:id`, `POST /api/solve`. Validar con Zod compartido. Especificar límites de payload/periodos y no permitir código ejecutable. API responde 400/422 para entrada inválida según contrato documentado; casos matemáticos parciales/ambiguos son resultados normales 200. Error interno 500 sin exponer stack. No autenticación ni base de datos obligatoria en v1; catálogo versionado JSON, preferencias locales opcionales. Si más adelante se requiere historial persistente multiusuario, decidir DB y auth aparte.

Ejemplo de payload (campos ausentes o null son desconocidos; nunca 0 por omisión):
```json
{"mode":"simple","known":{"A1":1000,"G":250,"i":0.12,"n":5},"payments":[],"target":"P","paymentPeriod":"year"}
```
El frontend convierte 12% a .12 o envía una estructura `rateSpec` para normalización en backend (evitar dos conversiones). Diseñar unión discriminada entre `simple` y `segments`; esta última añade horizonte, fecha focal, tramos, pagos únicos y condiciones de liquidación. Tipos de respuesta: status, values, steps, flows, totals, diagnostics, candidates, limits. Identificadores coherentes con el diccionario. Nunca duplicar el motor en React. Usar debounce ~200 ms, AbortController y secuencia para descartar respuestas viejas. Permitir resolver manualmente y cancelar/reiniciar pasos. La gráfica se alimenta de flows devueltos, sin recalcular resultados económicos.
