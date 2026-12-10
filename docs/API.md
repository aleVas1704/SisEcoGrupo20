# API de EcoSeries

Los endpoints usan JSON. El servicio escucha en 127.0.0.1:3001. Vite reenvía el prefijo /api desde el frontend.

| Método y ruta | Resultado |
|---|---|
| GET /api/health | Estado, servicio y fecha ISO. |
| POST /api/solve | Inferencia, pasos LaTeX, métricas, alternativas y sumatorias. |
| GET /api/exercises | Metadatos de los 16 ejercicios. |
| GET /api/exercises/:id | Enunciado abreviado, datos editables y variantes. |
| GET /api/dictionary | Definiciones, unidades, ejemplos y referencias. |
| GET /api/formulas | Fórmulas LaTeX y convenciones. |

Ejemplo de una serie vencida con i efectiva como fracción del periodo de pago.

~~~json
{"mode":"simple","known":{"A1":1000,"G":250,"i":0.12,"n":5},"payments":[],"target":"P","paymentPeriod":"year"}
~~~

El contrato valida los modos simple, segmented y loan. En simple se admiten pagos por posición, variantes de vencimiento y datos de ventas. En segmented se indican el horizonte, la fecha focal y los tramos. En loan se indican el principal, el plazo contractual, los ajustes a la cuota y el momento opcional de liquidación. Una tasa cotizada exige frecuencia de pago. La tasa nominal exige además el número de capitalizaciones por periodo de cotización.

Los valores omitidos o nulos representan incógnitas. Las tasas se expresan en fracción y los importes en una moneda homogénea. La API acepta hasta 100 KB, 600 posiciones y 100 tramos. Los estados son solved, partial, insufficient, inconsistent, multiple, invalid o search_limit. La respuesta incluye los valores conocidos y derivados por separado junto con procedencia, verificaciones y límites.

El estado HTTP es 200 para resultados matemáticos, incluidos los parciales, inconsistentes o múltiples. Las entradas inválidas devuelven 422. El JSON mal formado devuelve 400, un recurso inexistente 404, una solicitud demasiado grande 413 y un tipo de contenido incorrecto 415. Los errores internos usan 500 con un mensaje genérico.
