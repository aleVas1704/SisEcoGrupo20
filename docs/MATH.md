# Especificación matemática y alcance

## Asistencia y verificación de la segunda etapa

Las sugerencias usan cierre de dependencias y el evaluador de rango lineal existente. Se enumeran conjuntos mínimos de hasta cuatro variables, se excluyen las ya conocidas/deducidas y el propio objetivo, y se devuelven hasta ocho opciones. P/F/Ae no se cuentan como tres restricciones lineales independientes. Las rutas inversas se marcan condicionales, incluyendo plazo entero, tasa en dominio y multiplicidad. Los casos degenerados de tasa cero o gradiente cero tienen pruebas específicas. Esta asistencia no prueba identificabilidad global de cualquier sistema no lineal.

La traza enlaza cada resultado con un paso ejecutado y conserva los datos originales. Las relaciones simultáneas se representan como un solo paso de restricciones. Se añadieron comprobaciones por suma directa, último pago, F descontado y anualidad uniforme, además de las verificaciones originales por factores y sumatorias. Solo se muestra «Verificado» para comprobaciones realmente ejecutadas.

Las frecuencias personalizadas se expresan en meses positivos, usando razón de duraciones en la misma fórmula compuesta. Los lotes requieren tasa y plazo para acotar el coste de sensibilidad. Nunca se resuelve una fórmula financiera duplicada en el frontend.

Fuente académica: libro de Ingeniería Económica de Emir Vargas, Unidad 2, páginas impresas 26 (ej. 11–16), 32–33 (tres resueltos), 35 (siete para clase). En el PDF local son páginas 17, 23–24 y 26 (numeración base 1). Revisar las imágenes escaneadas, no confiar en OCR ni en respuestas de chat previas. Los ejemplos posteriores por tramos pueden servir como ampliación. No se incluye gradiente geométrico en el alcance actual. No copiar enunciados largos al repo público; redactar paráfrasis fieles y referencias.

## Modelo simple
Serie vencida con t=1..n, X_t=A1+(t-1)G. G con signo. P en t=0; F al final de n; Ae es cuota uniforme equivalente, no el primer pago. S es suma sin interés. Moneda coherente. Internamente i es fracción efectiva por intervalo de pago, no porcentaje; n entero positivo. UI acepta porcentaje y unidades. Variables iniciales null; no convertir vacío en 0.

Definir u=sum((1+i)^(-t)), v=sum((t-1)*(1+i)^(-t)), q=(1+i)^n. Entonces P=u*A1+v*G; F=q*P; Ae=P/u; Xn=A1+(n-1)G; S=n*A1+n(n-1)G/2. Para i=0, u=n, v=n(n-1)/2, q=1. Verificar estabilidad y límites de overflow. Mostrar fórmulas de factores del libro (P/A, P/G, F/A, F/G, A/G) y sustitución cuando proceda; verificar con sumatoria. No redondear operaciones intermedias; redondear solo la presentación y usar tolerancia explícita dependiente de precisión de datos.

## Reglas y resolución
1. Dos pagos en tiempos distintos: G=(Xb-Xa)/(b-a), A1=Xa-(a-1)G. Con n y Xn, Xn equivale a pago conocido en n. Detectar duplicados y contradicciones.
2. Con A1,G,n deducir Xn,S; despejar cada variable cuando denominadores no nulos. Con Xn,A1,G, n=(Xn-A1)/G+1; comprobar entero, G=0 no identifica n.
3. Con i,n, convertir P/F/Ae; construir restricciones lineales para A1,G a partir de P,F,Ae,Xn,S y pagos. Resolver rango 0/1/2, distinguir ecuaciones redundantes de independientes; verificar todas las restricciones. No confundir P,F,Ae con tres restricciones independientes.
4. Si i o n faltan: usar relaciones algebraicas válidas (p.ej. F/P cuando P no es 0 y cociente positivo), búsqueda discreta para n (1..600 configurable), raíces numéricas para i dentro de intervalo declarado. No usar bisección sin intervalo que cambie de signo; buscar soluciones múltiples, raíces tangentes/casos degenerados según estrategia, y declarar límites de búsqueda. Para i y n simultáneamente desconocidos, explorar n acotado y resolver las restricciones de tasa/rango; si no identificable, devolver parcial o ambiguo. No presentar «sin solución» global cuando solo se agotó un rango. No redondear n fraccionario a un entero sin comprobar residual. Permitir objetivo específico aun si otras incógnitas siguen abiertas.
5. Normalizar tasas efectivas equivalentes: i_pago=(1+i_origen)^(duración_pago/duración_origen)-1. Para nominal r con m capitalizaciones por periodo de cotización: i_pago=(1+r/m)^(m*duración_pago/duración_cotización)-1; continua exp(r*ratio)-1. Validar unidades, m y base de potencias; no asumir tasa anual/periodo sin dato.
6. Tramos uniformes/aritméticos: cada tramo contiene inicio, fin o n, A1,G, signo, pagos al final (anticipado/diferido se expresa por fechas). Permitir pagos únicos en t=0 o t>0, sumarlos sin perder signo. Definir fecha focal y horizonte comunes. V(t_focal)=sum(C_t*(1+i)^(t_focal-t)). Cada tramo conserva su primer término local. Calcular obligaciones/saldos de préstamos: B_t=B_(t-1)*(1+i)-pago_t; antes del pago t, B_(t-1)*(1+i); después, restar pago. Liquidación debe distinguir explícitamente antes/después del pago ordinario y no duplicarlo. No usar fórmula de serie simple para un flujo compuesto.
7. Datos indirectos del enunciado: cantidad de unidades × precio, porcentaje depositado, cuota normal derivada, periodicidad, cambios de tramo. Añadir campos estructurados donde sean necesarios, no interpretar texto libre mediante IA. Paráfrasis y mapeo manual para ejercicios precargados.

## Resultado del motor
Estados: solved (objetivo identificado), partial, insufficient, inconsistent, ambiguous, invalid, search_limit. Devolver valores conocidos/deducidos, procedencia, pasos estructurados (ruleId, inputs, formulaLatex, substitutionLatex, output, explanationEs), filas de flujo con pago, VP, VF y acumulados, totales, diagnósticos, candidatos y límites. Para información insuficiente sugerir conjuntos de variables independientes, no solo número de campos. Separar cálculos matemáticos de texto/UI. La API no ejecuta expresiones arbitrarias de usuario.

## Pruebas mínimas
- A1=1000,G=250,i=.12,n=5: P=sumatoria directa (verificar precisión); usar test independiente, no copiar cifra de la maqueta.
- A1=1200,G=-200,i=.10,n=5: pagos 1200,1000,800,600,400; F por suma capitalizada.
- A1=30000,X2=28000,Xn=10000,i=.0927: G=-2000, n=11; comprobar P por descuento directo.
- Despejes inversos A1,G; P+Xn+i+n como sistema independiente; P+F+i+n redundante; dos pagos no consecutivos; i=0,G=0,n=1; negativos; entradas incompatibles; falta de datos; n no entero; tasa con más de una raíz; tasa nominal y continua; préstamo por tramos con liquidación antes/después.
- Catálogo: 16 fixtures del libro, cada uno con página, datos originales verificados, objetivo, supuestos, resultado recalculado por método independiente, discrepancias explícitas y estado de verificación. No dar por buenos resultados del prototipo anterior. Si un enunciado es ambiguo, registrar variantes en vez de inventar una respuesta.

## Dominio implementado

- En la serie simple anticipada, el pago de posición 1 cae en t=0 y el último en t=n−1. La fecha de F sigue siendo t=n. Tanto los factores de VP como los de VF se multiplican por 1+i. En los tramos se declaran fechas explícitas y el origen puede incluir un pago.
- El solucionador conserva los valores ingresados y separa sus proyecciones. La eliminación se basa en filas independientes y revisa todas las restricciones. F, P y Ae comparten una sola restricción lineal para A1 y G con i y n fijos. Una fila degenerada puede determinar una proyección sin determinar ambos coeficientes.
- La aceptación numérica usa 10⁻⁸ absoluto más 2×10⁻¹⁰ veces la mayor magnitud comparada. Se admite una tolerancia adicional de moneda entre 0 y 0,5 para datos transcritos con redondeo. La búsqueda discreta abarca 1 a 600 pagos y expone los vecinos cuando se puede calcular el residual.
- La búsqueda de tasas explora de −95 % a 1 000 % en una malla de log(1+i). Refina cruces por bisección con una tolerancia de 10⁻¹³ en el espacio logarítmico y contrasta extremos locales. La malla puede omitir raíces cercanas y raíces que se encuentren fuera del intervalo. Un candidato siempre debe pasar las restricciones originales. Se muestran hasta 24 alternativas.
- Los tramos y préstamos se resuelven con sus calendarios declarados. La inferencia inversa de parámetros arbitrarios entre tramos queda fuera del modelo implementado. En los préstamos, se valora desde el prestatario y el saldo acreedor se desplaza según equivalencia financiera. El saldo exigible negativo se informa como exceso sin generar un cobro adicional.
