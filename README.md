# SISECO — GRUPO 20

## Tema: Series variables aritméticas

**Integrantes:**
- Escobar Vasquez Ignacio Alex
- Rudy Daniel Contreras Rojas

---
# EcoSeries

Calculadora académica de Ingeniería Económica para series variables aritméticas. A partir de datos conocidos, determina equivalencias y muestra el procedimiento, la sumatoria y el flujo de efectivo.

## Ejecutar localmente

Requiere Node.js 22.18 o posterior y npm 10 o posterior.

~~~sh
npm ci
npm run dev
~~~

- Frontend en [http://127.0.0.1:5173](http://127.0.0.1:5173/)
- API en [http://127.0.0.1:3001/api/health](http://127.0.0.1:3001/api/health)

La calculadora comienza vacía. Puedes introducir datos de una serie simple, configurar tramos o simular la liquidación de un préstamo. **Probar ejemplo** carga el caso de mantenimiento del camión. La biblioteca permite abrir los 16 ejercicios del libro.

## Herramientas de la segunda etapa

- **Modo sencillo/avanzado** conserva los datos al cambiar. Ctrl+Enter resuelve. Se aceptan `1.500,25`, `1500.25` y `1500,25`; un separador aislado se interpreta como decimal y se muestra el valor interpretado. Deshacer/rehacer guarda hasta 50 cambios agrupados.
- **¿Qué información falta?** propone conjuntos de datos y lleva el foco al campo. **Origen de una variable** explica regla, fórmula y dependencias; fijar un resultado como entrada requiere un clic explícito. El árbol usa los pasos reales del motor.
- **Mis ejercicios** guarda, recupera, renombra, duplica, busca y marca favoritos. IndexedDB conserva ejercicios y el último borrador, localStorage conserva preferencias. Al iniciar se ofrece recuperar la sesión. Los datos permanecen en ese navegador y origen; usar 5173 y 4173 crea bibliotecas distintas.
- **Herramientas del ejercicio** contiene edición del flujo, comparación, sensibilidad e intercambio. Una edición individual solicita convertir el calendario a tramos. La comparación admite ocho copias y muestra diferencias de P/F/Ae/S. La sensibilidad admite hasta 40 puntos mediante un solo lote del backend.
- Importación de enunciados por patrones, CSV/TSV, XLSX y JSON con confirmación previa. XLSX se procesa en un Worker. Exportación PDF con KaTeX y gráfica, XLSX con valores numéricos y fórmulas de sumatoria, copia de resultados/LaTeX/procedimientos y JSON versionado para compartir.
- **Presentación y funcionamiento local** ajusta 0–10 decimales, símbolo monetario y formato numérico. Estas preferencias no cambian las operaciones ni convierten monedas.

## Alcance y límites reales

- El motor explora hasta 600 pagos y tasas numéricas entre −95 % y 1 000 %. Una malla finita puede omitir raíces próximas. La asistencia estructural devuelve hasta ocho conjuntos de hasta cuatro campos; las inversiones son condicionales y no constituyen una prueba global de unicidad.
- Los calendarios admiten hasta 100 tramos. El editor convierte movimientos en tramos de un pago con confirmación. Los préstamos se modifican desde sus ajustes contractuales. Los escenarios por lotes exigen tasa y plazo explícitos.
- El extractor reconoce patrones comunes y señala condiciones no comprendidas; no interpreta cualquier enunciado. La importación de pagos admite hasta 100 filas, 1–2 columnas y archivos de 2 MB. XLSX usa la primera hoja, acepta valores y rechaza fórmulas/fechas/enlaces. La lectura se cancela a los 15 segundos. El separador CSV se selecciona explícitamente.
- **Sin conexión** se conservan preferencias y ejercicios, y la interfaz ya cargada permite recuperar/editar. Resolver requiere la API local. Recargar requiere Vite o su vista previa. Se evaluó `vite-plugin-pwa`; no se incorporó service worker ni resolución offline. Una futura PWA debe versionar conjuntamente caché y motor. No hay cuentas, sincronización remota ni servicios de IA.
- PDF exporta cada fórmula como imagen de KaTeX y texto/tablas como contenido del documento. Las fórmulas son legibles, pero no tienen semántica matemática accesible dentro del PDF. El árbol puede requerir zoom en móvil; el procedimiento textual y el diálogo de origen siguen disponibles.
- `npm audit` conserva cinco avisos moderados en la cadena Node de `glob`/`archiver` de ExcelJS. Los avisos altos de `unzipper` y el de `uuid` se corrigieron mediante overrides. La aplicación usa el bundle de navegador para hojas de cálculo, sin extracción de archivos al disco. No se aplicó el downgrade incompatible que propone audit. Vite mantiene avisos de tamaño para ExcelJS y comentarios de Zod.

## Verificar

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

En Windows puedes usar Chrome instalado con `$env:ECOSERIES_BROWSER='chrome'` antes de ejecutar las pruebas de navegador. Las capturas comparativas se guardan en `artifacts/visual/`. Para probar las compilaciones, ejecuta `npm run start -w @ecoseries/api` y, en otra terminal, `npm run preview -w @ecoseries/web`. La vista previa se sirve en el puerto 4173.

Para ejecutar Playwright contra esos servidores compilados, define `$env:ECOSERIES_BASE_URL='http://127.0.0.1:4173'` y ejecuta `npm run test:e2e`. Elimina esa variable al volver a probar desarrollo. `artifacts/exports/` contiene los PDF/XLSX generados por las pruebas y está excluido de Git.

## Código y referencias

- `apps/web` contiene React, Vite y las composiciones de la interfaz aprobada.
- `apps/api` expone Express y valida los contratos de entrada y salida.
- `packages/contracts`, `packages/engine` y `packages/catalog` contienen los contratos Zod, el motor y la biblioteca.
- [Especificación matemática](docs/MATH.md), [verificación de los 16 ejercicios](docs/EXERCISES_ANALYSIS.md), [API](docs/API.md) y [componentes reutilizados](docs/COMPONENTS.md).

El PDF se conserva en `references/local/`, fuera del control de versiones. La aplicación importa `references/approved-custom.css` y se compara con `references/approved-interface.html`.

