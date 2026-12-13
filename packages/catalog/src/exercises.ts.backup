import type { Exercise, SolveInput, Values } from "@ecoseries/contracts";

type Simple = Extract<SolveInput, { mode: "simple" }>;
const simple = (known: Values, target: Simple["target"], paymentPeriod: Simple["paymentPeriod"] = "year"): Simple =>
  ({ mode: "simple", known, target, ...(paymentPeriod ? { paymentPeriod } : {}) });

const earlyLoan: SolveInput = {
  mode: "loan", known: { i: 0.0125 }, paymentPeriod: "month",
  loan: { principal: 250000, term: 48, settlement: { t: 12, timing: "before" }, adjustments: [{ start: 7, count: 5, A1: 12000, G: 12000 }] },
};

export const exercises: Exercise[] = [
  {
    id: "p26-11", title: "Ingresos crecientes", page: 26, category: "Aplicación", difficulty: "Básica",
    description: "Un ingreso de 1 200 al final del primer año sube 300 cada año hasta el año 11. Valora la serie hoy con interés anual del 15 %.",
    objectives: ["P"], notes: [], input: simple({ A1: 1200, G: 300, i: 0.15, n: 11 }, "P"),
  },
  {
    id: "p26-12", title: "Compra a cuotas decrecientes", page: 26, category: "Aplicación", difficulty: "Básica",
    description: "Una computadora se paga con 90 al final del primer mes y doce mensualidades adicionales, cada una 5 menor que la anterior. El interés mensual es 1,5 %.",
    objectives: ["P"], notes: ["Son 13 pagos en total."], input: simple({ A1: 90, G: -5, i: 0.015, n: 13 }, "P", "month"),
  },
  {
    id: "p26-13", title: "Primera cuota de un préstamo", page: 26, category: "Aplicación", difficulty: "Intermedia",
    description: "Un préstamo de 4 000 se cancela en cinco pagos que aumentan 250 por periodo. Halla el primer pago a una tasa del 12 %.",
    objectives: ["A1"], notes: ["La duración del periodo no está indicada. Se aplica el 12 % por intervalo de pago."],
    input: { mode: "simple", known: { P: 4000, G: 250, i: 0.12, n: 5 }, target: "A1" },
  },
  {
    id: "p26-14", title: "Arrendamiento de un almacén", page: 26, category: "Aplicación", difficulty: "Básica",
    description: "El alquiler de un almacén empieza en 25 000 al cierre del primer año y aumenta 1 800 al año. Determina el importe equivalente hoy por diez años al 8 %.",
    objectives: ["P"], notes: [], input: simple({ A1: 25000, G: 1800, i: 0.08, n: 10 }, "P"),
  },
  {
    id: "p26-15", title: "Primer depósito de ahorro", page: 26, category: "Aplicación", difficulty: "Intermedia",
    description: "Quince depósitos anuales aumentan 1 200 por año. Al finalizar el año 15 el ahorro acumulado al 5 % asciende a 190 500. Calcula el primer depósito.",
    objectives: ["A1"], notes: ["Se suponen depósitos al cierre de cada año."], input: simple({ F: 190500, G: 1200, i: 0.05, n: 15 }, "A1"),
    variants: [{
      label: "Depósitos al inicio de cada año",
      input: { mode: "simple", timing: "advance", known: { F: 190500, G: 1200, i: 0.05, n: 15 }, paymentPeriod: "year", target: "A1" },
    }],
  },
  {
    id: "p26-16", title: "Liquidar un préstamo de 48 meses", page: 26, category: "Aplicación", difficulty: "Avanzada",
    description: "Préstamo de 250 000 a 48 meses al 1,25 % mensual. El aumento de cuota es 12 000 por mes, con extras de 24 000 y 36 000 en los meses 8 y 9. Liquida antes de la cuota 12.",
    objectives: ["Cuota contractual", "Liquidación"], notes: ["La lectura principal aplica el primer extra en el mes 7. La variante trata la séptima mensualidad como ordinaria."],
    input: earlyLoan,
    variants: [{
      label: "Séptima cuota ordinaria",
      input: { ...earlyLoan, loan: { ...earlyLoan.loan, adjustments: [{ start: 8, count: 4, A1: 24000, G: 12000 }] } },
    }],
  },
  {
    id: "r-1", title: "Fondo de mantenimiento del camión", page: 32, category: "Resuelto", difficulty: "Básica",
    description: "El mantenimiento de un camión cuesta 1 000 al final del primer año, aumenta 250 al año y dura cinco años. Halla el depósito actual a una tasa anual de 12 %.",
    objectives: ["P"], notes: ["El segundo importe del diagrama y un importe intermedio impreso difieren del enunciado."],
    input: simple({ A1: 1000, G: 250, i: 0.12, n: 5 }, "P"),
  },
  {
    id: "r-2", title: "Ahorros equivalentes de Oliver y Laura", page: 32, category: "Resuelto", difficulty: "Intermedia",
    description: "Oliver deposita 1 000 al cierre del primer año y aumenta 300 cada año durante cinco años más. Calcula la cuota anual fija de Laura que iguala el saldo al final del año seis al 10 %.",
    objectives: ["Ae"], notes: ["El enunciado y el cálculo prevalecen sobre una etiqueta inconsistente del diagrama de la página 33."],
    input: simple({ A1: 1000, G: 300, i: 0.1, n: 6 }, "Ae"),
  },
  {
    id: "r-3", title: "Depósitos anuales decrecientes", page: 33, category: "Resuelto", difficulty: "Básica",
    description: "Un depósito de 1 200 al cierre del primer año disminuye 200 cada año durante cuatro años más. Determina el saldo tras el quinto depósito con interés anual del 10 %.",
    objectives: ["F"], notes: ["La sumatoria da 5 115,92. El libro imprime 5 115,89 y una línea intermedia utiliza −250."],
    input: simple({ A1: 1200, G: -200, i: 0.1, n: 5 }, "F"),
  },
  {
    id: "c-1", title: "Venta en cuotas semestrales", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Cuotas semestrales vencidas de 30 000, 28 000 y 26 000 continúan por gradiente hasta una última de 10 000. Halla el plazo y el valor presente al 9,27 % semestral.",
    objectives: ["n", "P"], notes: [],
    input: { ...simple({ A1: 30000, Xn: 10000, i: 0.0927 }, "all", "semester"), payments: [{ t: 2, value: 28000 }, { t: 3, value: 26000 }] },
  },
  {
    id: "c-2", title: "Ahorro de ingresos de ventas", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Se venden 300 unidades al mes por un año. El precio inicial de 180 aumenta 20 cada mes. Se ahorra la mitad de los ingresos con interés mensual de 0,66 %.",
    objectives: ["F"], notes: ["Se supone que cada depósito se hace al cierre del mes."],
    input: { ...simple({ i: 0.0066, n: 12 }, "F", "month"), revenue: { units: 300, price: 180, increment: 20, saving: 0.5 } },
  },
  {
    id: "c-3", title: "Plazo entero y tasa mensual", page: 35, category: "Para clase", difficulty: "Avanzada",
    description: "El valor presente declarado es 33 558. Los pagos semestrales vencidos son 400, 550, 700 y siguen el gradiente. El interés efectivo es 0,5 % mensual.",
    objectives: ["n"], notes: ["Dentro de 1 a 600 semestres, ningún plazo entero reproduce el valor presente. Compara las dos cuotas vecinas."],
    input: {
      ...simple({ A1: 400, P: 33558 }, "n", "semester"),
      payments: [{ t: 2, value: 550 }, { t: 3, value: 700 }], amountTolerance: 0.5,
      rate: { kind: "effective", value: 0.005, period: "month" },
    },
  },
  {
    id: "c-4", title: "Deuda con gradiente semestral", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Una deuda se amortiza con cuotas semestrales vencidas de 40 000, 38 500, 37 000 y así sucesivamente hasta 10 000. Determina el plazo y el valor presente al 4,04 % semestral.",
    objectives: ["n", "P"], notes: [],
    input: { ...simple({ A1: 40000, Xn: 10000, i: 0.0404 }, "all", "semester"), payments: [{ t: 2, value: 38500 }, { t: 3, value: 37000 }] },
  },
  {
    id: "c-5", title: "Liquidación con tasa nominal trimestral", page: 35, category: "Para clase", difficulty: "Avanzada",
    description: "Préstamo de 300 000 a 36 meses con tasa nominal anual del 8 % capitalizable trimestralmente. Desde el mes siete el extra aumenta 8 000 al mes. Calcula el saldo antes de la cuota 12.",
    objectives: ["Cuota contractual", "Liquidación", "Exceso"], notes: ["Se capitaliza 2 % por trimestre y se usa su tasa mensual equivalente."],
    input: {
      mode: "loan", paymentPeriod: "month", rate: { kind: "nominal", value: 0.08, period: "year", compounds: 4 },
      loan: { principal: 300000, term: 36, adjustments: [{ start: 7, count: 5, A1: 8000, G: 8000 }], settlement: { t: 12, timing: "before" } },
    },
  },
  {
    id: "c-6", title: "Préstamo con incremento fijo", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Un préstamo de 8 000 se paga en cinco cuotas crecientes. Cada pago aumenta 500 sobre el anterior y la tasa es 15 %. Encuentra la primera cuota.",
    objectives: ["A1"], notes: ["Se aplica el 15 % por intervalo de pago."],
    input: { mode: "simple", known: { P: 8000, G: 500, i: 0.15, n: 5 }, target: "A1" },
  },
  {
    id: "c-7", title: "Séptima cuota de un préstamo", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Una deuda de 3 800 al 9 % anual se cancela con siete pagos vencidos, cada uno 90 menor que el anterior. Encuentra la cuota del séptimo año.",
    objectives: ["Xn"], notes: [], input: simple({ P: 3800, G: -90, i: 0.09, n: 7 }, "Xn"),
  },
];
