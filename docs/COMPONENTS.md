# Catálogo de reutilización de componentes

Estado: selección técnica inicial; no implica que se hayan instalado ni integrado. Verificar versiones compatibles y licencias en fase 0. No copiar código de sitios sin licencia. Los componentes deben ser los mismos en toda la aplicación. Prioridad: HTML aprobado y su CSS > librería oficial equivalente > composición mínima.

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

Las páginas Navbar, Card, Accordion, ECharts dataset y KaTeX API se localizaron durante la preparación del proyecto. Los demás enlaces son puntos de partida a verificar en Codex. Bootstrap/React-Bootstrap/Bootstrap Icons/KaTeX usan licencias permisivas según sus proyectos; verificar el archivo LICENSE de la versión instalada; ECharts Apache-2.0. Conservar avisos de licencia. No usar una librería adicional de animaciones o UI si el CSS aprobado y Bootstrap bastan.

Registro de implementación (rellenar por componente): `componente | ruta local | ejemplo exacto | versión | licencia | modificaciones | estado de prueba`.

Registro de esta fase:
- `estructura responsive | apps/web/src/main.tsx | https://react-bootstrap.github.io/docs/layout/grid/ | react-bootstrap 2.10.x / Bootstrap 5.3.x | MIT | scaffold inicial; se conserva la paleta aprobada en CSS | typecheck y build OK`
- `estado de API | apps/web/src/main.tsx | https://icons.getbootstrap.com/ | bootstrap-icons 1.11.x | MIT | icono oficial de actividad, sin SVG propio | build OK`
- `hero financiero | apps/web/src/styles.css | references/approved-interface.html | CSS aprobado local | según referencia | adaptación mínima de colores y tipografía para verificar conectividad, sin rediseño | build OK`
