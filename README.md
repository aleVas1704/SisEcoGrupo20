# EcoSeries — repositorio inicial

Aplicación académica de ingeniería económica: solucionador de series variables aritméticas, con interfaz aprobada New Abnormal / Amarillo-tinta.

## Inicio en Codex
1. Abre esta carpeta como workspace (no abras solo el HTML).
2. Lee `AGENTS.md` y `PROMPT_CODEX.md`. Pega el mensaje inicial de este README en Codex.
3. Sigue las fases de implementación. El primer commit es un scaffold de planificación, no una app full-stack ejecutable. No hay dependencias instaladas ni API implementada todavía.
4. Para ver la referencia funcional limitada, abre `references/approved-interface.html` en tu navegador.

Mensaje inicial: «Lee AGENTS.md y PROMPT_CODEX.md. Implementa la fase 0 y luego la fase 1, respetando el HTML aprobado. No rediseñes la interfaz. Reutiliza componentes existentes, documenta su origen y ejecuta las pruebas. Actualiza docs/PROGRESS.md antes de terminar».

## Carpetas
- `apps/web`: frontend React + TypeScript + Vite.
- `apps/api`: API Express + TypeScript.
- `packages/contracts`: esquemas Zod, contratos comunes.
- `packages/engine`: motor matemático puro e independiente.
- `packages/catalog`: diccionario y biblioteca verificable.
- `docs`: reglas, decisiones, componentes, pruebas y progreso.
- `references`: HTML aprobado y CSS extraído; PDF local ignorado por Git (no subir el libro sin permiso).
- `tests/e2e`: pruebas de usuario.

El repositorio Git local tiene un commit inicial. No se ha creado repositorio remoto. Para publicar un repositorio privado propio, crea el remoto y añade su URL mediante `git remote add origin <URL>` y `git push -u origin main`. No hagas público el PDF ni fuentes/activos de terceros sin permiso.
