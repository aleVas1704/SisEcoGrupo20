# Instrucciones persistentes para agentes de código

## Objetivo y límites
EcoSeries resuelve gradientes aritméticos mediante datos estructurados, no mediante IA generativa. El diseño aprobado en `references/approved-interface.html` es la autoridad visual. No cambiar paleta, tipografía, layout, iconos, temática financiera ni animaciones por una reinterpretación estética. Leer `docs/DESIGN.md`, `docs/COMPONENTS.md` y `docs/MATH.md` antes de tocar el módulo correspondiente.

## Reutilización obligatoria
Antes de escribir un componente visual, buscar en el código existente, luego en React-Bootstrap y Bootstrap Icons, luego en ejemplos oficiales de Bootstrap/ECharts/KaTeX. Priorizar composición de componentes ya existentes y adaptar clases CSS/tokens. Registrar en `docs/COMPONENTS.md` el componente, URL de ejemplo, licencia, alternativa y motivo. No crear botones, tarjetas, modales, dropdowns, inputs, tooltips, tablas, acordeones, barras de navegación ni gráficos desde cero. No añadir dependencias redundantes. Si no existe equivalente, reutilizar el HTML/CSS aprobado o documentar el bloqueo; solo implementar un adaptador mínimo o composición de dominio, nunca una librería propia. Si el entorno no tiene red, usar dependencias ya disponibles y registrar el bloqueo, sin afirmar haber consultado documentación.

## Economía de tokens
No leer ni copiar los bloques minificados de Bootstrap ni bundles base64 en el HTML de referencia. Usar `references/approved-custom.css`, selectores puntuales y DOM/screenshot. No repetir archivos completos en chat. Abrir solo archivos relevantes, usar búsquedas focalizadas, cambios pequeños, scripts oficiales de scaffolding, lockfile y pruebas enfocadas. No crear documentación duplicada. Mantener `docs/PROGRESS.md` como resumen corto para retomar sesiones. No usar capturas generadas como sustituto de interfaz real.

## Calidad
TypeScript estricto, funciones puras, esquema compartido, una sola fuente de verdad matemática en backend/engine. Nunca hardcodear respuestas de ejercicios. Nulo significa desconocido; cero es un dato válido. Verificar contradicciones, soluciones múltiples, no identificabilidad y tolerancias. No afirmar cobertura universal sin pruebas. No modificar resultados del libro silenciosamente. Cada fase: ejecutar lint, typecheck, pruebas pertinentes, actualizar progreso y commit si procede. No publicar, desplegar ni crear cuentas sin autorización. Mantener los textos en español y accesibles por teclado.
