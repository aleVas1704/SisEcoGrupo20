# Progreso de EcoSeries

## Segunda etapa · 2026-12-10 · entrega local verificada

- Auditoría inicial: 43 pruebas de motor/API/catálogo y ocho de Chrome correctas. Primera etapa conservada en `62e3b34`. Se mantienen las discrepancias del libro documentadas.
- Implementados modos sencillo/avanzado, entrada decimal local, limpiar individual, Ctrl+Enter, trazabilidad por paso, sugerencias mínimas condicionadas al rango y duración personalizada de tasas. Se invalidan resultados al editar.
- IndexedDB mediante Dexie conserva borrador versionado y biblioteca personal con búsqueda, favoritos, duplicado, renombrado y eliminación explícita. Historial de 50 cambios agrupa escritura y conserva deshacer/rehacer sin capturar Ctrl+Z de los campos.
- React Flow representa pasos ejecutados. ECharts permite editar el calendario con conversión explícita a tramos. Comparación y sensibilidad utilizan `/api/solve/batch` (40 escenarios, tasa y plazo explícitos).
- Importación por patrones, tablas CSV/TSV/XLSX y JSON con vista previa y confirmación. Exportaciones PDF, XLSX, JSON y portapapeles verificadas en Chrome, también contra la compilación de producción.
- Verificación final: typecheck, lint, build y 60 pruebas Vitest/Supertest correctas, incluyendo los 16 ejercicios y sus variantes. Las 19 pruebas de Chrome pasan en desarrollo y producción. Axe no encontró infracciones automatizables en las pantallas examinadas. Capturas reales a 390, 768, 1024 y 1366 px; las herramientas nuevas se revisaron a 390, 768 y 1366 px.
- Dependencias: overrides de `unzipper` 0.12.5 y `uuid` 11.1.1 comprobados con npm ls. Quedan cinco avisos moderados en glob/archiver de ExcelJS, sin avisos altos. Se usa su bundle de navegador y no se extraen archivos al disco. El downgrade sugerido por audit es incompatible; el alcance queda registrado en README.
- PDF de tres páginas renderizado y revisado: fórmulas KaTeX legibles, gráfica y tablas completas. XLSX reabierto con ExcelJS: seis hojas, importes numéricos y fórmulas SUM con resultado almacenado correcto. Se corrigió la captura inicialmente vacía de fórmulas.
- Se corrigieron un bucle de transiciones entre pestañas diferidas y las etiquetas de los filtros. Las importaciones XLSX se ejecutan en Worker con límite de 15 segundos para mantener la interfaz disponible.
- Rendimiento medido: JavaScript inicial de 749 KB a 485 KB (156 KB gzip) al diferir KaTeX. ExcelJS, React Flow y PDF se cargan al usarlos. Cinco lotes de 40 calendarios de 600 periodos respondieron en 527–966 ms durante pruebas concurrentes, medida local no garantizada en otros equipos. ExcelJS mantiene aviso de tamaño y Zod avisos de comentarios de compilación.
- API compilada activa en 127.0.0.1:3001 y frontend compilado en 127.0.0.1:4173 al cierre. Se comprobó health por el proxy y se ejecutaron las 19 pruebas sobre estos servidores. El Excel de comparación conserva ocho resultados con sus diferencias y entradas independientes.
- Límites y extensiones futuras: extractor no universal, lectura de hasta 100 pagos/2 MB, lotes con tasa y plazo explícitos, búsqueda numérica acotada, zoom del árbol en móvil y PDF con fórmulas rasterizadas. Se evaluó Vite PWA; resolver requiere API y recargar la interfaz requiere servidor. Los datos locales sobreviven a fallos de conexión. No se implementó service worker, sincronización remota ni segundo motor.
- Commits de implementación: `5b61c91` (asistencia, traza y lotes), `3240f45` (persistencia, herramientas e intercambio). El commit de cierre añade optimización, accesibilidad, pruebas de producción y documentación. El libro, capturas e informes de prueba siguen excluidos de Git; no hay publicación ni despliegue remoto.

## Entrega local · 2026-12-03

- Monorepo operativo con React y Vite, API Express y contratos Zod de entrada y salida. `npm ci` reproduce la instalación sobre Node 22.18+.
- Motor para gradientes vencidos y anticipados, restricciones lineales, inferencia de plazo y tasa, conversiones, calendarios por tramos, ajustes de cuotas y liquidación. Resultados parciales y alternativas comparten los mismos cálculos que la tabla y la gráfica.
- Interfaz React migrada desde la referencia aprobada. Paletas, navegación, hero animado, calculadora inicialmente vacía, ayuda contextual, biblioteca, procedimiento guiado, fórmulas KaTeX y flujo ECharts.
- Las 16 entradas se verificaron en las cuatro páginas escaneadas. Quince casos tienen solución para sus convenciones documentadas. El ejercicio para clase 3 registra los valores de 24 y 25 pagos en lugar de asignar un plazo incompatible. El análisis recoge las variantes de los ejercicios 15 y 16 de la página 26.
- Verificación local con ESLint, TypeScript estricto, 43 pruebas Vitest y Supertest, compilación y ocho pruebas en Chrome. Capturas reales del original y la aplicación a 1366×768 y 390×844. También se comprobó el ancho a 1024 y 768 px y se corrigió el desbordamiento de la barra en tablet.
- Dominio de búsqueda de 1 a 600 pagos y tasas numéricas entre −95 % y 1 000 %. El muestreo puede omitir raíces próximas. Los tramos requieren calendario explícito. Vite genera avisos de tamaño de paquete y comentarios de Zod. ECharts se carga al mostrar el primer flujo.

La referencia original HTML y el libro se mantienen en `references/`. Las capturas están en `artifacts/visual/`. El análisis detallado, los ejemplos de API y el inventario visual están en `docs/`.
