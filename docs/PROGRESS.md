# Progreso

- [x] Referencia aprobada copiada, reglas de diseño y reutilización documentadas.
- [x] Arquitectura inicial, alcance, contrato API y estructura de carpetas propuestos.
- [x] Fase 0: inventario, comparación de componentes y scaffolding.
- [ ] Fase 1: motor simple y pruebas, contratos compartidos.
- [ ] Fase 2: API y catálogo base, integración.
- [ ] Fase 3: migración visual fiel y pruebas responsive.
- [ ] Fase 4: tramos, conversiones, raíces y catálogo de 16 ejercicios.
- [ ] Fase 5: pruebas finales, documentación y build.

Estado actual: scaffold full-stack ejecutable con endpoint de salud y proxy Vite.

## Sesión 2026-12-03

- Cambios: monorepo npm workspaces; `apps/web` React/Vite; `apps/api` Express; paquetes `contracts`, `engine` y `catalog`; contratos Zod para salud; pantalla inicial mínima con tema `aurora` y estado de conexión.
- Inventario: la referencia aprobada contiene equivalentes para navbar, cards, formularios, botones, dropdowns, overlays, modales, acordeón, tablas, ECharts y KaTeX; se registró la primera reutilización en `docs/COMPONENTS.md`.
- Pruebas ejecutadas: `npm run typecheck` OK; `npm run build` OK; `GET http://127.0.0.1:3001/api/health` OK; `GET http://127.0.0.1:5173/api/health` vía proxy OK; frontend Vite HTTP 200.
- Bloqueo/riesgo: el modo `tsx watch` falló en este entorno con `uv_os_get_passwd returned ENOMEM`; el API compilado se verificó directamente con Node. El PDF local existe, pero aún no se ha inspeccionado ni convertido en catálogo.
- Siguiente tarea: implementar contratos de entrada/salida y motor simple de series aritméticas con pruebas independientes de sumatoria, factores y casos insuficientes/contradictorios.
