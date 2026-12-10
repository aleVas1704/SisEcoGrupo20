# Progreso de EcoSeries

## Segunda etapa · 2026-12-10 · en verificación

- Auditoría inicial: 43 pruebas de motor/API/catálogo y ocho de Chrome correctas. Primera etapa conservada en `62e3b34`. Se mantienen las discrepancias del libro documentadas.
- Implementados modos sencillo/avanzado, entrada decimal local, limpiar individual, Ctrl+Enter, trazabilidad por paso, sugerencias mínimas condicionadas al rango y duración personalizada de tasas. Se invalidan resultados al editar.
- IndexedDB mediante Dexie conserva borrador versionado y biblioteca personal con búsqueda, favoritos, duplicado, renombrado y eliminación explícita. Historial de 50 cambios agrupa escritura y conserva deshacer/rehacer sin capturar Ctrl+Z de los campos.
- React Flow representa pasos ejecutados. ECharts permite editar el calendario con conversión explícita a tramos. Comparación y sensibilidad utilizan `/api/solve/batch` (40 escenarios, tasa y plazo explícitos).
- Importación por patrones, tablas CSV/TSV/XLSX y JSON con vista previa. Exportaciones PDF, XLSX, JSON y portapapeles implementadas, pendientes de terminar la verificación real de navegador y revisión visual del PDF.
- Verificación actual: 60 pruebas Vitest/Supertest correctas, typecheck y lint correctos. Las siete pruebas de segunda etapa en Chrome pasan, incluyendo XLSX en Web Worker, descargas y portapapeles. Las ocho anteriores también pasaron antes de las últimas extensiones.
- Dependencias: se actualizaron `unzipper` a 0.12.5 y `uuid` a 11.1.1 mediante overrides compatibles con las APIs usadas por ExcelJS. Quedan cinco avisos moderados transitivos, se revisará su alcance al cierre.
- PDF de tres páginas renderizado y revisado: fórmulas KaTeX legibles, gráfica y tablas completas. XLSX reabierto con ExcelJS: seis hojas, importes numéricos y fórmulas SUM con resultado almacenado correcto. Se corrigió la captura inicialmente vacía de fórmulas.
- Se corrigieron un bucle de transiciones entre pestañas diferidas y las etiquetas de los filtros. Las importaciones XLSX se ejecutan en Worker con límite de 15 segundos para mantener la interfaz disponible.
- Pendiente de cierre: ejecución integral final, compilación con Worker, capturas finales de herramientas en móvil/escritorio, comprobación de producción y documentación de límites. Resolver sigue requiriendo API local; no se implementó service worker ni segundo motor.

## Entrega local · 2026-12-03

- Monorepo operativo con React y Vite, API Express y contratos Zod de entrada y salida. `npm ci` reproduce la instalación sobre Node 22.18+.
- Motor para gradientes vencidos y anticipados, restricciones lineales, inferencia de plazo y tasa, conversiones, calendarios por tramos, ajustes de cuotas y liquidación. Resultados parciales y alternativas comparten los mismos cálculos que la tabla y la gráfica.
- Interfaz React migrada desde la referencia aprobada. Paletas, navegación, hero animado, calculadora inicialmente vacía, ayuda contextual, biblioteca, procedimiento guiado, fórmulas KaTeX y flujo ECharts.
- Las 16 entradas se verificaron en las cuatro páginas escaneadas. Quince casos tienen solución para sus convenciones documentadas. El ejercicio para clase 3 registra los valores de 24 y 25 pagos en lugar de asignar un plazo incompatible. El análisis recoge las variantes de los ejercicios 15 y 16 de la página 26.
- Verificación local con ESLint, TypeScript estricto, 43 pruebas Vitest y Supertest, compilación y ocho pruebas en Chrome. Capturas reales del original y la aplicación a 1366×768 y 390×844. También se comprobó el ancho a 1024 y 768 px y se corrigió el desbordamiento de la barra en tablet.
- Dominio de búsqueda de 1 a 600 pagos y tasas numéricas entre −95 % y 1 000 %. El muestreo puede omitir raíces próximas. Los tramos requieren calendario explícito. Vite genera avisos de tamaño de paquete y comentarios de Zod. ECharts se carga al mostrar el primer flujo.

La referencia original HTML y el libro se mantienen en `references/`. Las capturas están en `artifacts/visual/`. El análisis detallado, los ejemplos de API y el inventario visual están en `docs/`.
