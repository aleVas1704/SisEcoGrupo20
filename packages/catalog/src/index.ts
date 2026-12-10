import type { DictionaryEntry, Formula } from "@ecoseries/contracts";
export { exercises } from "./exercises.ts";

export const formulas: Formula[] = [
  { id: "payment", name: "Pago en el periodo t", latex: "X_t=A_1+(t-1)G", note: "El primer término recibe cero incrementos." },
  { id: "sum", name: "Suma aritmética", latex: "S=n[2A_1+(n-1)G]/2", note: "Total nominal de los pagos." },
  { id: "present", name: "Valor presente", latex: "P=\\sum_{t=1}^{n}X_t(1+i)^{-t}=A_1(P/A)+G(P/G)", note: "Fecha focal cero." },
  { id: "future", name: "Valor futuro", latex: "F=\\sum_{t=1}^{n}X_t(1+i)^{n-t}=P(1+i)^n", note: "Fecha focal n." },
  { id: "pa", name: "Factores de serie uniforme", latex: "(P/A)=\\frac{1-(1+i)^{-n}}{i},\\quad(F/A)=\\frac{(1+i)^n-1}{i}", note: "Ambos factores valen n a tasa cero." },
  { id: "pg", name: "Factores del gradiente", latex: "(P/G)=\\frac{(P/A)-n(1+i)^{-n}}{i},\\quad(F/G)=\\frac{(F/A)-n}{i}", note: "Ambos factores valen n(n−1)/2 a tasa cero." },
  { id: "annual", name: "Cuota uniforme equivalente", latex: "Ae=A_1+G(A/G),\\quad(A/G)=\\frac{1}{i}-\\frac{n}{(1+i)^n-1}", note: "A tasa cero, A/G vale (n−1)/2." },
  { id: "rates", name: "Tasas equivalentes", latex: "i_e=(1+j/m)^{m d}-1,\\quad i_c=e^{rd}-1", note: "d es la duración del pago sobre la de la cotización. Para una tasa efectiva, m=1." },
  { id: "focal", name: "Equivalencia en una fecha focal", latex: "V_f=\\sum_t C_t(1+i)^{f-t}", note: "Incluye pagos únicos, anticipados y diferidos." },
  { id: "balance", name: "Saldo de préstamo", latex: "B_t=B_{t-1}(1+i)-C_t", note: "El interés se aplica antes de la cuota de la fecha." },
  { id: "revenue", name: "Depósito a partir de ventas", latex: "A_1=u p s,\\quad G=u\\Delta p\\,s", note: "Unidades u, precio inicial p, aumento Δp y fracción ahorrada s." },
];

const entries: [string, string, string, string, string, string[], string, string][] = [
  ["A1", "Primer pago", "Importe de la primera cuota de la serie.", "Moneda", "Fija la base de los flujos.", ["payment", "present"], "Si la primera cuota es 1 000, A1 = 1 000.", "Confundir A1 con Ae."],
  ["G", "Gradiente aritmético", "Diferencia monetaria entre pagos consecutivos.", "Moneda por periodo", "Su signo distingue aumento y descenso.", ["payment", "pg"], "Entre 120 y 95, G = −25.", "Usar un porcentaje de crecimiento geométrico."],
  ["i", "Tasa efectiva por pago", "Interés compuesto durante un intervalo de pago.", "% en el formulario", "Traslada importes entre fechas.", ["rates", "pa"], "0,5 % mensual equivale a cerca de 3,04 % semestral.", "Dividir una tasa efectiva anual entre doce."],
  ["n", "Número de pagos", "Cantidad entera de términos de la serie.", "Pagos", "Fecha del último pago en la serie simple vencida.", ["payment", "sum"], "Una cuota inicial y doce adicionales son 13 pagos.", "Redondear un plazo fraccionario."],
  ["P", "Valor presente", "Equivalente de los flujos en el periodo cero.", "Moneda", "Permite comparar con un pago único hoy.", ["present"], "110 en un periodo al 10 % valen 100 hoy.", "Sumar los pagos sin descontarlos."],
  ["F", "Valor futuro", "Equivalente de los flujos al final del horizonte.", "Moneda", "Mide cuánto acumula la serie.", ["future"], "100 hoy al 10 % valen 110 en un periodo.", "Capitalizar el último pago un periodo extra."],
  ["Ae", "Cuota uniforme equivalente", "Pago fijo con el mismo valor presente que la serie.", "Moneda por pago", "Compara una serie variable con otra uniforme.", ["annual"], "A tasa cero, Ae es el promedio de los pagos simples.", "Tratar Ae como el primer pago."],
  ["Xn", "Último pago", "Importe de la última cuota de la progresión.", "Moneda", "Relaciona ambos extremos con el gradiente.", ["payment"], "Con 100, 120 y 140, Xn = 140.", "Multiplicar G por n en lugar de n−1."],
  ["S", "Suma nominal", "Suma de pagos sin trasladarlos de fecha.", "Moneda", "Cuenta el efectivo pagado o cobrado.", ["sum"], "100 + 120 + 140 = 360.", "Confundir S con P o F."],
  ["Xt", "Pago individual", "Importe observado en la posición t.", "Moneda", "Dos posiciones distintas permiten inferir G.", ["payment"], "Un tercer pago de 140 es t=3, Xt=140.", "Registrar dos importes diferentes en el mismo periodo."],
  ["t", "Periodo", "Posición de un pago desde el origen.", "Periodos", "Ubica el momento de la operación.", ["payment", "focal"], "El periodo 0 representa hoy.", "Confundir el índice de pago con la fecha focal."],
  ["f", "Fecha focal", "Fecha común a la que se trasladan los flujos.", "Periodos", "Permite comparar los importes en una fecha.", ["focal"], "Con f=2 se valora todo en el segundo periodo.", "Mezclar equivalencias de fechas distintas."],
  ["j", "Tasa nominal", "Tasa cotizada con m capitalizaciones.", "% por periodo cotizado", "Su tasa por capitalización es j/m.", ["rates"], "8 % nominal anual trimestral implica 2 % trimestral.", "Usar el cociente para pagos de otra frecuencia."],
  ["r", "Tasa continua", "Tasa que entra en el exponente del factor compuesto.", "% por periodo cotizado", "El factor efectivo es exp(rd)−1.", ["rates"], "10 % continuo anual implica exp(0,10)−1 anual efectivo.", "Usarla directamente como tasa efectiva."],
  ["B", "Saldo pendiente", "Deuda después de aplicar el pago de la fecha.", "Moneda", "Un saldo negativo indica un crédito en el modelo.", ["balance"], "110 exigibles menos una cuota de 40 dejan saldo 70.", "Contar dos veces la cuota al liquidar."],
  ["tramo", "Tramo de pagos", "Serie local con inicio, plazo, base y gradiente.", "Moneda y periodos", "Se combina con otros tramos conservando fechas y signos.", ["payment", "focal"], "Un tramo de un pago en t=0 modela un desembolso inmediato.", "Continuar automáticamente el gradiente de otro tramo."],
  ["ahorro", "Fracción de ventas ahorrada", "Parte de los ingresos que se deposita.", "% de ingresos", "Escala la base y el incremento por igual.", ["revenue"], "Ahorrar la mitad de 600 produce un depósito de 300.", "Aplicar el porcentaje solo al primer depósito."],
];

export const dictionary: DictionaryEntry[] = entries.map(
  ([symbol, name, definition, unit, interpretation, formulas, example, mistake]) =>
    ({ symbol, name, definition, unit, interpretation, formulas, example, mistake }),
);
