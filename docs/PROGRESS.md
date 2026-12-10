# Progreso de EcoSeries

## Entrega local · 2026-12-03

- Monorepo operativo con React y Vite, API Express y contratos Zod de entrada y salida. `npm ci` reproduce la instalación sobre Node 22.18+.
- Motor para gradientes vencidos y anticipados, restricciones lineales, inferencia de plazo y tasa, conversiones, calendarios por tramos, ajustes de cuotas y liquidación. Resultados parciales y alternativas comparten los mismos cálculos que la tabla y la gráfica.
- Interfaz React migrada desde la referencia aprobada. Paletas, navegación, hero animado, calculadora inicialmente vacía, ayuda contextual, biblioteca, procedimiento guiado, fórmulas KaTeX y flujo ECharts.
- Las 16 entradas se verificaron en las cuatro páginas escaneadas. Quince casos tienen solución para sus convenciones documentadas. El ejercicio para clase 3 registra los valores de 24 y 25 pagos en lugar de asignar un plazo incompatible. El análisis recoge las variantes de los ejercicios 15 y 16 de la página 26.
- Verificación local con ESLint, TypeScript estricto, 43 pruebas Vitest y Supertest, compilación y ocho pruebas en Chrome. Capturas reales del original y la aplicación a 1366×768 y 390×844. También se comprobó el ancho a 1024 y 768 px y se corrigió el desbordamiento de la barra en tablet.
- Dominio de búsqueda de 1 a 600 pagos y tasas numéricas entre −95 % y 1 000 %. El muestreo puede omitir raíces próximas. Los tramos requieren calendario explícito. Vite genera avisos de tamaño de paquete y comentarios de Zod. ECharts se carga al mostrar el primer flujo.

La referencia original HTML y el libro se mantienen en `references/`. Las capturas están en `artifacts/visual/`. El análisis detallado, los ejemplos de API y el inventario visual están en `docs/`.
