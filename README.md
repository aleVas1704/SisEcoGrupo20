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

## Código y referencias

- `apps/web` contiene React, Vite y las composiciones de la interfaz aprobada.
- `apps/api` expone Express y valida los contratos de entrada y salida.
- `packages/contracts`, `packages/engine` y `packages/catalog` contienen los contratos Zod, el motor y la biblioteca.
- [Especificación matemática](docs/MATH.md), [verificación de los 16 ejercicios](docs/EXERCISES_ANALYSIS.md), [API](docs/API.md) y [componentes reutilizados](docs/COMPONENTS.md).

El PDF se conserva en `references/local/`, fuera del control de versiones. La aplicación importa `references/approved-custom.css` y se compara con `references/approved-interface.html`.
