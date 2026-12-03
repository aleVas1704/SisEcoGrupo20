# PROMPT MAESTRO PARA CODEX — EcoSeries

Actúa como desarrollador full-stack senior y especialista en ingeniería económica. Construye EcoSeries, una aplicación académica real para resolver series variables aritméticas. Trabaja directamente sobre este repositorio, no te limites a explicar ni devolver archivos gigantes en el chat. Lee primero AGENTS.md, README.md y los documentos pertinentes de docs/. Respeta las siguientes restricciones incluso cuando cambie de sesión.

## 1. Objetivo y experiencia
El usuario empieza con todos los campos numéricos vacíos. Introduce únicamente datos conocidos del ejercicio, puede indicar una incógnita o «todas las posibles», y el motor identifica relaciones y resuelve sin necesidad de seleccionar una fórmula. Muestra valores proporcionados y deducidos diferenciados, reglas, fórmula original, despeje, sustitución, resultado y explicación breve. Los cálculos, sumatorias y resultados se actualizan en tiempo real, con opción de resolución guiada paso a paso o completa. Al final mostrar gráfico de flujo de efectivo con signo y tiempo correcto, y explicación del resultado. Añade biblioteca de ejercicios editables del libro y diccionario de cada variable: tooltip al pasar cursor o enfocar, detalle al pulsar. Si los datos son insuficientes o contradictorios, explicar qué ocurre; nunca rellenar datos inventados. No es un chatbot, no usa LLM ni requiere claves API.

## 2. Diseño congelado: no rediseñar
La referencia obligatoria es references/approved-interface.html, el último HTML aprobado por el usuario. Abre la página y conserva su composición, navbar, hero financiero, tarjetas, iconos, formas, animaciones, colores y tipografía. No usar Bento Grid, neo-brutalismo, una landing nueva ni cambiar a otra estética. Tema Amarillo/tinta por defecto, inspirado en The New Abnormal de The Strokes: #111718 fondo, #1B2324 panel, #F8C522 amarillo, #26B9C9 turquesa, #F36D59 coral, #48C4E6 celeste, #F5EEDB crema. Tipografía global gruesa igual al prototipo (Arial Black/Inter/Montserrat/Helvetica Neue/Arial), sin serif ni cursivas, pesos 700–900. Mantener la excepción técnica para fuentes matemáticas e iconos. Usa docs/DESIGN.md y references/approved-custom.css, que extrae estilos propios sin la librería minificada. El HTML antiguo es referencia y prototipo, no fuente de verdad matemática.

## 3. Prohibido reinventar componentes visuales
Antes de escribir un componente, busca equivalentes en el repositorio y luego ejemplos de librerías reales en sus páginas oficiales. Usa docs/COMPONENTS.md como inventario; registra URL, versión, licencia y adaptación. Reutiliza directamente React-Bootstrap y Bootstrap Icons con las clases del prototipo. Para gráficas, ECharts; para fórmulas, KaTeX. Para el hero y movimientos, conserva la composición y CSS existentes. No construyas botones, cards, tooltips, modales, formularios, tablas, dropdowns, gráficas, iconos ni sistema de diseño de cero. Los archivos React pueden componer y parametrizar componentes importados: un módulo de variables o una lista de pasos sí es lógica de dominio, no un nuevo componente visual primitivo. Si no encuentras equivalencia, reutiliza la pieza existente en el HTML; si tampoco sirve, documenta el bloqueo y crea solo un adaptador mínimo si es imprescindible. No copiar de sitios sin permiso ni usar paquetes abandonados. No usar generadores de imágenes para la UI. No añadir más librerías por estética. Si no tienes conexión, declara esa limitación y usa el inventario local.

## 4. Arquitectura y herramientas
Monorepo npm workspaces con TypeScript estricto:
- apps/web: React + Vite + React-Bootstrap + Bootstrap 5 + Bootstrap Icons + KaTeX + Apache ECharts. Consumir API con fetch/AbortController o una única capa de consultas si realmente se necesita.
- apps/api: Node.js LTS compatible + Express + Zod. Validación, endpoints y manejo de errores. Vite proxy /api en desarrollo. No usar IA para resolver.
- packages/contracts: schemas y tipos de entrada/salida compartidos.
- packages/engine: funciones puras, factores, reglas, inferencia, álgebra lineal, búsqueda numérica, tramos, verificación, pasos y filas de sumatoria.
- packages/catalog: ejercicios JSON, diccionario y metadatos de fuentes.
- Vitest para unit/integration, Supertest para API, Playwright para E2E. ESLint, Prettier, lockfile. Usa scaffolding oficial y dependencias estables compatibles, no inventes versiones. Configura comandos raíz npm run dev, build, lint, typecheck, test y test:e2e; documenta requisitos de Node y puertos. Evita duplicar paquetes o motores. No agregar DB, auth, Docker o despliegue hasta que el objetivo los requiera.

Estructura objetivo (ajusta solo por requisitos técnicos y registra el cambio):
```
apps/web/src/{pages,features,lib,styles}/
apps/api/src/{routes,services,middleware}/
packages/contracts/src/{schemas,types}/
packages/engine/src/{factors,rules,solver,numerics,segments,verification}/
packages/catalog/{data,src}/
tests/e2e/
docs/
references/
AGENTS.md
README.md
package.json
package-lock.json
```
El backend importa engine y catalog; frontend solo contracts y API, no una implementación duplicada de fórmulas. No dividir archivos por capricho: módulos pequeños con responsabilidades claras.

## 5. Matemáticas
Sigue docs/MATH.md. Modela A1,G,i,n,P,F,Ae,Xn,S y pagos conocidos (t,Xt); usa n entero, i efectiva por periodo en fracción, gradiente con signo, y null para desconocido. Resuelve por reglas encadenadas, rango de ecuaciones lineales, raíces acotadas y búsqueda de n entero. Clasifica casos: relaciones entre pagos, cálculos directos, despejes, deducciones encadenadas, múltiples incógnitas, equivalencias, tasa/plazo desconocidos, conversiones y tramos con liquidación anticipada. Evita if-else por número de ejercicio. Cada regla registra ID, requisitos, restricciones, fórmula LaTeX, sustitución, valores calculados y explicación. Permite soluciones parciales y múltiples; verifica todos los datos originales y los límites numéricos. Trata i=0, G=0, n=1, signos negativos y redundancia; no asumir que cuatro campos cualesquiera bastan. Conserva precisión interna y explica discrepancias. Diseña el motor para poder extender las reglas sin cambiar la interfaz.

Fuente principal: references/local/libro-ingenieria-economica.pdf. Inspecciona las páginas escaneadas impresas 26, 32, 33 y 35 (PDF 17, 23, 24, 26). Construye matriz de los 16 ejercicios: 6 varios, 3 resueltos, 7 para clase. Verifica enunciados y resultados por cálculo independiente; registra página y supuestos. No des por correctas las cifras de respuestas previas o del prototipo. Si falta PDF o red, registra el bloqueo; no inventes enunciados. No subir el PDF a Git. El catálogo utiliza el motor, jamás respuestas almacenadas como solución.

## 6. API y frontend
Implementa docs/API.md: POST /api/solve, GET /api/health, GET /api/dictionary, GET /api/exercises, GET /api/exercises/:id. Diseña contrato discriminado simple/tramos. Estados del motor solved/partial/insufficient/inconsistent/ambiguous/invalid/search_limit con mensajes útiles. Debounce de ~200 ms en edición, cancelar solicitudes anteriores y descartar respuestas obsoletas. Botón resolver manual; limpiar deja todo vacío; demo y biblioteca cargan solo datos conocidos. Mostrar las variables deducidas sin escribirlas automáticamente sobre campos de entrada, para no convertirlas en restricciones cuando cambia un dato. Procedimiento guiado reiniciable; sumatorias en tabla con acumulados; gráfico interactivo con tooltip, valores positivos/negativos, fecha focal y unidades. Los datos de demostración no deben confundirse con resultados del usuario. Accesibilidad, responsive, sin desbordamientos y soporte de movimiento reducido. Sin formularios de login ni botones decorativos sin función.

## 7. Ejecución incremental
Fase 0: inspecciona repo, referencia visual y librerías. Completa inventario de componentes similares con fuentes oficiales; captura HTML aprobado en navegador si disponible; inicializa workspaces, scaffolds, scripts, lockfile y CI básico. No alterar el diseño todavía. Entrega plan de archivos breve.
Fase 1: contratos + motor simple con reglas algebraicas y sistema lineal + pruebas independientes. Documenta variables no identificables.
Fase 2: API + catálogo/diccionario base + integración, validación de solicitudes y respuestas.
Fase 3: migración del HTML aprobado a React mediante componentes reutilizados. Mantener apariencia. Integrar API, gráficos, KaTeX, tooltip, sumatoria y flujo guiado. Capturas de comparación en 1366×768 y 390×844. No marcar como fiel si no se pudo inspeccionar.
Fase 4: resolver numéricamente tasas y n, conversiones, tramos, liquidación, entradas indirectas; analizar y validar los 16 ejercicios. Incluir fixtures de regresión y documentar límites de dominio.
Fase 5: pruebas finales, npm build, responsive, teclado, errores de red, cancelar peticiones, rendimiento y README de ejecución. No desplegar ni publicar remoto sin autorización.

En cada sesión trabaja una fase o una tarea verificable, no regeneres el proyecto entero. Antes de terminar ejecuta las pruebas relevantes y guarda un commit pequeño si Git está disponible. Actualiza docs/PROGRESS.md con lo realizado, pruebas reales, fallos y próximo paso. No marques fases como hechas por generar código sin probarlo. No gastes tokens transcribiendo dependencias minificadas ni mostrando todo el código en el chat. Usa la terminal y edición de archivos. Reporta cambios, comandos y bloqueos concisamente.

## 8. Criterios de aceptación
- Vista inicial idéntica en intención y composición a la referencia, con todos los campos vacíos y tema amarillo/tinta. Todas las letras siguen la familia gruesa aprobada.
- Componentes visuales importados o reutilizados, registro de origen y licencias, sin primitivas duplicadas.
- Motor reproducible sin servicios de IA, calcula desde combinaciones de datos suficientes y detecta casos degenerados e incompatibles.
- API y frontend integrados; actualizaciones correctas en tiempo real; pasos explicados; sumatoria y gráfica con los mismos resultados del backend.
- Los 16 ejercicios principales del libro tienen prueba, enunciado verificado y estado claro; las discrepancias se documentan. No prometer resolución de cualquier ejercicio fuera del modelo y límites declarados.
- Build y pruebas ejecutadas realmente; instrucciones de instalación en README; ningún secreto ni libro protegido en Git remoto.

Comienza ahora por la fase 0. Si la fase 0 es correcta, sigue por la fase 1 dentro de la sesión cuando sea viable. No pidas confirmación para decisiones técnicas reversibles; registra supuestos. Pregunta solo si una decisión irreversible, acceso o ambigüedad de fuente lo exige.
