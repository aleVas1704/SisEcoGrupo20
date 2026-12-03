# Contrato visual aprobado

Referencia primaria: `references/approved-interface.html`. El CSS extraído conserva el orden de cascada del prototipo, incluyendo estilos históricos; limpiar duplicados únicamente después de una comparación visual, no de manera especulativa. Abrir el HTML y capturar la versión inicial a 1366×768 y móvil 390×844 antes de migrar. Comparar capturas reales al finalizar.

Tema principal (Amarillo / tinta, `data-theme=aurora`):
- fondo `#111718`, panel `#1B2324`, superficie `#273234`
- amarillo `#F8C522`, turquesa `#26B9C9`, amarillo claro `#FFE18A`
- coral `#F36D59`, celeste `#48C4E6`, crema `#F5EEDB`
- texto secundario `#B8C6C4`, línea `#F5EEDB24`, arena `#E4D6AC`
- conservar los otros temas si funcionan; no cambiar el predeterminado.

Tipografía aprobada: `"Arial Black","Inter","Montserrat","Helvetica Neue",Arial,sans-serif`, sin serif ni cursivas, pesos 700–900, espaciado -0.025em a -0.035em. Conservar familia en navegación, formularios, botones, resultados, tablas, diálogos y mensajes. No forzar fuente sobre glifos de iconos ni KaTeX (requieren sus fuentes especializadas). No redistribuir fuentes comerciales. Evitar cambiar tamaños arbitrariamente; resolver desbordamientos adaptando layout, no eliminando el carácter tipográfico.

Secciones actuales: cabecera/navbar horizontal; hero financiero «El valor del dinero, a través del tiempo.» con tarjeta animada; módulos; calculadora de variables; métricas P/F/Ae; flujo; ruta de resolución; sumatoria; biblioteca, diccionario y fórmulas en diálogos. Mantener distribución, formas y textos principales. La maqueta no es requisito de inventar nuevos módulos. Reutilizar las animaciones CSS existentes, con prefers-reduced-motion, y no añadir glow/3D nuevos sin aprobación.

Accesibilidad: foco visible, contraste, labels reales, tooltip con teclado y clic en móvil, estados vacíos útiles, aria-live moderado, tablas con encabezados. No convertir textos en imágenes.
