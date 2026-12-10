# Catálogo de reutilización de componentes

## Segunda etapa

| Composición | Origen y ejemplo consultado | Licencia, alternativa y motivo |
|---|---|---|
| Herramientas y modos | [React-Bootstrap Tabs](https://react-bootstrap.github.io/docs/components/tabs/), Accordion, Form, Alert y Modal existentes | MIT. Se componen los controles instalados, conservando el CSS aprobado. Evita crear navegación, formularios y diálogos propios. |
| Dependencias matemáticas | [React Flow ejemplos](https://reactflow.dev/examples), [repositorio y licencia](https://github.com/xyflow/xyflow/blob/main/LICENSE) | MIT. Nodos estándar, Controls y Background, composición por pasos. Alternativa descartada: motor SVG propio. |
| Editor y escenarios | [ECharts eventos](https://echarts.apache.org/handbook/en/concepts/event/) | Apache-2.0. Click de barras, series line y bar existentes. Alternativa: arrastre, pospuesto para evitar cambios involuntarios. |
| Biblioteca local | [Dexie React](https://dexie.org/docs/Tutorial/React) | Apache-2.0. IndexedDB versionada sin servidor ni cuentas. Alternativa: localStorage, reservado a preferencias pequeñas. |
| Tablas importadas | [Papa Parse](https://www.papaparse.com/docs), [ExcelJS](https://github.com/exceljs/exceljs) | MIT. CSV con comillas y delimitador explícito, XLSX de valores numéricos. Evita parser CSV propio. |
| Informe académico | [jsPDF](https://github.com/parallax/jsPDF), [AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable), [html-to-image](https://github.com/bubkoo/html-to-image), KaTeX existente | MIT. AutoTable pagina filas, KaTeX renderiza fórmulas y html-to-image conserva los glifos. Alternativa: impresión del navegador, sin descarga PDF directa. |

Las herramientas pesadas se cargan mediante importación dinámica. No se incorporaron Zustand, TanStack Query ni React Hook Form porque el estado y el formulario existentes permiten estas extensiones sin duplicar dependencias.

Verificación de accesibilidad mediante [axe-core y Playwright](https://playwright.dev/docs/accessibility-testing), dependencia de desarrollo MPL-2.0. Se combina con pruebas de teclado, foco, tamaños responsive y capturas reales. Los escaneos automatizados no sustituyen pruebas con lectores de pantalla reales. [Vite PWA](https://vite-pwa-org.netlify.app/guide/) se consultó para evaluar caché e instalación, sin añadirla como dependencia en esta etapa.

La interfaz React reutiliza las clases de la maqueta mediante la importación del CSS aprobado. Los componentes interactivos delegan su comportamiento a las bibliotecas indicadas.

| Necesidad | Reutilizar | Fuente oficial |
|---|---|---|
| Estructura, responsive | Container, Row, Col (React-Bootstrap) | https://react-bootstrap.github.io/docs/layout/grid/ |
| Navbar | Navbar, Nav, NavDropdown, Offcanvas | https://react-bootstrap.github.io/docs/components/navbar/ |
| Tarjetas, métricas, módulos | Card, Card.Body, Card.Title | https://react-bootstrap.github.io/docs/components/cards/ |
| Entradas | Form.Group, Form.Label, Form.Control, InputGroup, Form.Select | https://react-bootstrap.github.io/docs/forms/overview/ |
| Botones | Button, ButtonGroup | https://react-bootstrap.github.io/docs/components/buttons/ |
| Menú de paletas | Dropdown | https://react-bootstrap.github.io/docs/components/dropdowns/ |
| Ayuda de variables | OverlayTrigger, Tooltip, Modal para detalle | https://react-bootstrap.github.io/docs/components/overlays/ |
| Biblioteca/diccionario | Modal, ListGroup, Form.Control | https://react-bootstrap.github.io/docs/components/modal/ |
| Procedimiento | Accordion, Badge, Button | https://react-bootstrap.github.io/docs/components/accordion/ |
| Sumatorias | Table responsive | https://react-bootstrap.github.io/docs/components/table/ |
| Estados y errores | Alert, Spinner | https://react-bootstrap.github.io/docs/components/alerts/ |
| Iconos | Bootstrap Icons (SVG oficiales por nombre) | https://icons.getbootstrap.com/ |
| Gráfica financiera | Apache ECharts, bar/line, tooltip, dataset, resize, dataZoom si procede | https://echarts.apache.org/handbook/en/concepts/dataset/ |
| Fórmulas | KaTeX, renderToString con trust=false | https://katex.org/docs/api |
| Animaciones del hero | CSS y HTML aprobados (no crear escena nueva) | references/approved-interface.html |

| Integración | Versión y licencia | Adaptación y alternativa considerada |
|---|---|---|
| Barra, cuadrícula, paletas, tarjetas y recursos en main.tsx | React-Bootstrap 2.10, Bootstrap 5.3 · MIT | Composición con clases aprobadas y ajuste para tablet. Modal gestiona el foco y el cierre. |
| Calculadora en Calculator.tsx | React-Bootstrap 2.10 · MIT | Form, Accordion, OverlayTrigger y Tooltip gestionan controles, paneles y ayuda. La alternativa era el posicionamiento manual de la maqueta. |
| Procedimiento y sumatorias en Results.tsx | React-Bootstrap 2.10 · MIT | Accordion, ButtonGroup, Alert y Table conservan la distribución. La tabla usa encabezado fijo. |
| Iconos en shared.tsx | Bootstrap Icons 1.13 · MIT | Glifos de la misma función visual mediante la fuente instalada. Alternativa: SVG por icono. |
| Flujo matemático en FlowCanvas.tsx | Apache ECharts 6.1 · Apache-2.0 | Barras, leyenda, tooltips, zoom y ajuste al espacio mediante la [guía oficial](https://echarts.apache.org/handbook/en/how-to/chart-types/bar/basic-bar/). Carga diferida hasta disponer de flujos. |
| Fórmulas en shared.tsx | KaTeX 0.19 · MIT | renderToString con trust desactivado. Recibe LaTeX desde el motor. |
| Hero en main.tsx y approved-custom.css | Maqueta local aprobada | Tarjeta ilustrativa, órbita y animación CSS conservan las clases de referencia. |
