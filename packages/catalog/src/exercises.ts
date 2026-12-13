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
    description: "Encuentre el valor presente de una serie de ingresos en la cual el flujo de caja en el año 1 es $ 1 200 y crece en $ 300 por año hasta el año 11. Use una tasa de interés anual de 15 %.",
    objectives: ["P"], notes: [], input: simple({ A1: 1200, G: 300, i: 0.15, n: 11 }, "P"),
  },
  {
    id: "p26-12", title: "Compra a cuotas decrecientes", page: 26, category: "Aplicación", difficulty: "Básica",
    description: "Una comercializadora vende computadoras personales bajo las siguientes condiciones: se hace un primer pago de $ 90 un mes después de la fecha de adquisición y doce pagos mensuales adicionales, cada uno de los cuales disminuye en $ 5 el pago del mes anterior (el segundo mes se pagarán $ 85, el tercer mes $ 80, etc.). Si el interés que carga la comercializadora es de 1,5 % mensual, ¿cuál será el valor a pagar al contado por la compra de la computadora?",
    objectives: ["P"], notes: ["Son 13 pagos en total."], input: simple({ A1: 90, G: -5, i: 0.015, n: 13 }, "P", "month"),
  },
  {
    id: "p26-13", title: "Primera cuota de un préstamo", page: 26, category: "Aplicación", difficulty: "Intermedia",
    description: "Una persona pide $ 4 000 prestados y acuerda pagarlos en 5 pagos. El segundo pago será mayor que el primero por $ 250; el tercero será mayor que el segundo por $ 250 y así sucesivamente. Si la tasa de interés es del 12 %, ¿cuál es el valor del primer pago?",
    objectives: ["A1"], notes: ["La duración del periodo no está indicada. Se aplica el 12 % por intervalo de pago."],
    input: { mode: "simple", known: { P: 4000, G: 250, i: 0.12, n: 5 }, target: "A1" },
  },
  {
    id: "p26-14", title: "Arrendamiento de un almacén", page: 26, category: "Aplicación", difficulty: "Básica",
    description: "Una compañía con rápido crecimiento en la industria, descubrió que se le está agotando el espacio en el almacén de materias primas. Stock's S.R.L. le ofreció un contrato para arrendar un almacén cercano en $ 25 000 por año con incrementos anuales de $ 1 800 durante 10 años. Los pagos se harán al final de cada año, comenzando en el año 1 a partir de hoy. La tasa de interés constante es 8 %. ¿Qué cantidad total pagada hoy sería equivalente al plan de pago de arrendamiento de 10 años?",
    objectives: ["P"], notes: [], input: simple({ A1: 25000, G: 1800, i: 0.08, n: 10 }, "P"),
  },
  {
    id: "p26-15", title: "Primer depósito de ahorro", page: 26, category: "Aplicación", difficulty: "Intermedia",
    description: "Durante 15 años una persona ahorró una cierta cantidad de tal forma que el depósito del año siguiente siempre fue superior en $ 1 200 a la cantidad depositada el año anterior. El interés que se pagó por este tipo de ahorros fue de 5 % anual. Si al final de los 15 años se contaba con $ 190 500, ¿cuál fue la cantidad que se depositó el primer año?",
    objectives: ["A1"], notes: ["Se suponen depósitos al cierre de cada año."], input: simple({ F: 190500, G: 1200, i: 0.05, n: 15 }, "A1"),
    variants: [{
      label: "Depósitos al inicio de cada año",
      input: { mode: "simple", timing: "advance", known: { F: 190500, G: 1200, i: 0.05, n: 15 }, paymentPeriod: "year", target: "A1" },
    }],
  },
  {
    id: "p26-16", title: "Liquidar un préstamo de 48 meses", page: 26, category: "Aplicación", difficulty: "Avanzada",
    description: "Una empresa pidió un préstamo por $ 250 000 y acordó liquidar la deuda en 48 mensualidades iguales, empezando a pagar un mes después de haber recibido el préstamo, por el que le cobran una tasa de interés de 1,25 % mensual. La empresa pagó las primeras 7 mensualidades, y el negocio ha ido tan bien, que a partir del séptimo mes, incrementó su pago en $ 12 000 al mes; de manera que en el mes 8, pagó la mensualidad normal más $ 24 000; en el mes 9 pagó la mensualidad normal más $ 36 000, etc. Antes de efectuar el pago 12, decidió liquidar todo el adeudo restante en una sola suma en ese momento. ¿A cuánto asciende este último pago en el mes 12?",
    objectives: ["Cuota contractual", "Liquidación"], notes: ["La lectura principal aplica el primer extra en el mes 7. La variante trata la séptima mensualidad como ordinaria."],
    input: earlyLoan,
    variants: [{
      label: "Séptima cuota ordinaria",
      input: { ...earlyLoan, loan: { ...earlyLoan.loan, adjustments: [{ start: 8, count: 4, A1: 24000, G: 12000 }] } },
    }],
  },
  {
    id: "r-1", title: "Fondo de mantenimiento del camión", page: 32, category: "Resuelto", difficulty: "Básica",
    description: "Una fábrica de textiles acaba de comprar un camión con vida útil de 5 años. El ingeniero estima que los costos de mantenimiento del camión durante el primer año serán de $ 1 000. Se espera además que dichos costos de mantenimiento suban conforme envejezca el camión, a una tasa de $ 250 anuales durante su vida útil. Suponga que los costos de mantenimiento ocurren al final de cada año. La empresa quiere establecer una cuenta de mantenimiento que obtenga un interés de 12 % al año. Todos los gastos de mantenimiento en el futuro se pagarán de esta cuenta. ¿Cuánto debe depositar la empresa en la cuenta ahora?",
    objectives: ["P"], notes: ["El segundo importe del diagrama y un importe intermedio impreso difieren del enunciado."],
    input: simple({ A1: 1000, G: 250, i: 0.12, n: 5 }, "P"),
  },
  {
    id: "r-2", title: "Ahorros equivalentes de Oliver y Laura", page: 32, category: "Resuelto", difficulty: "Intermedia",
    description: "Oliver y Laura acaban de abrir dos cuentas de ahorros en su banco cooperativo. Estas cuentas generan un interés anual de 10 %. Oliver quiere depositar $ 1 000 en su cuenta al final del primer año y aumentar esta cantidad $ 300 en cada uno de los próximos 5 años. Laura quiere depositar una cantidad igual cada año durante los próximos 6 años. ¿Cuál debe ser la magnitud del depósito anual de Laura para que las dos cuentas tengan saldos iguales al término de 6 años?",
    objectives: ["Ae"], notes: ["El enunciado y el cálculo prevalecen sobre una etiqueta inconsistente del diagrama de la página 33."],
    input: simple({ A1: 1000, G: 300, i: 0.1, n: 6 }, "Ae"),
  },
  {
    id: "r-3", title: "Depósitos anuales decrecientes", page: 33, category: "Resuelto", difficulty: "Básica",
    description: "Suponga que hace una serie de depósitos anuales en una cuenta bancaria que paga un interés del 10 %. El depósito inicial al término del primer año es de $ 1 200. Las cantidades de los depósitos disminuyen en $ 200 al final de los siguientes 4 años. ¿Cuánto tendría después del quinto depósito?",
    objectives: ["F"], notes: ["La sumatoria da 5 115,92. El libro imprime 5 115,89 y una línea intermedia utiliza −250."],
    input: simple({ A1: 1200, G: -200, i: 0.1, n: 5 }, "F"),
  },
  {
    id: "c-1", title: "Venta en cuotas semestrales", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "En un plan de ventas lo adeudado se cancela con cuotas semestrales vencidas, de la siguiente manera: primera cuota de $ 30 000, segunda de $ 28 000, tercera de $ 26 000 y así sucesivamente; la deuda se extingue con un último pago de $ 10 000. Hallar: a. El número de cuotas para cancelar la deuda. b. El valor presente de la deuda, a la tasa de rendimiento de 9,27 % semestral.",
    objectives: ["n", "P"], notes: [],
    input: { ...simple({ A1: 30000, Xn: 10000, i: 0.0927 }, "all", "semester"), payments: [{ t: 2, value: 28000 }, { t: 3, value: 26000 }] },
  },
  {
    id: "c-2", title: "Ahorro de ingresos de ventas", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Una fábrica se comprometió a entregar 300 unidades de su producto de cada mes, durante un año. El precio por unidad del artículo es de $ 180 el primer mes y aumentará en $ 20 cada mes. Si deposita la mitad de estos ingresos en una cuenta que paga el 0,66 % mensual, ¿cuánto tendrá ahorrado la empresa por este concepto al final del año?",
    objectives: ["F"], notes: ["Se supone que cada depósito se hace al cierre del mes."],
    input: { ...simple({ i: 0.0066, n: 12 }, "F", "month"), revenue: { units: 300, price: 180, increment: 20, saving: 0.5 } },
  },
  {
    id: "c-3", title: "Plazo entero y tasa mensual", page: 35, category: "Para clase", difficulty: "Avanzada",
    description: "Si el valor presente de una serie de pagos hechos al final de cada semestre es $ 33 558, a una tasa de 0,5 % mensual y los pagos son como se describen: el primer pago es de $ 400, el segundo de $ 550, el tercero de $ 700 y así sucesivamente. Determine el número de pagos realizados.",
    objectives: ["n"], notes: ["Dentro de 1 a 600 semestres, ningún plazo entero reproduce el valor presente. Compara las dos cuotas vecinas."],
    input: {
      ...simple({ A1: 400, P: 33558 }, "n", "semester"),
      payments: [{ t: 2, value: 550 }, { t: 3, value: 700 }], amountTolerance: 0.5,
      rate: { kind: "effective", value: 0.005, period: "month" },
    },
  },
  {
    id: "c-4", title: "Deuda con gradiente semestral", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "En un plan de ventas lo adeudado se cancela con cuotas semestrales vencidas, de la siguiente manera: primera cuota de $ 40 000, segunda de $ 38 500, tercera de $ 37 000 y así sucesivamente; la deuda se extingue con un último pago de $ 10 000. Hallar: a. El número de cuotas para cancelar la deuda. b. El valor presente de la deuda, a la tasa de rendimiento de 4,04 % semestral.",
    objectives: ["n", "P"], notes: [],
    input: { ...simple({ A1: 40000, Xn: 10000, i: 0.0404 }, "all", "semester"), payments: [{ t: 2, value: 38500 }, { t: 3, value: 37000 }] },
  },
  {
    id: "c-5", title: "Liquidación con tasa nominal trimestral", page: 35, category: "Para clase", difficulty: "Avanzada",
    description: "Una empresa pidió un préstamo por $ 300 000 y acordó liquidar la deuda en 36 mensualidades iguales, empezando a pagar un mes después de haber recibido el préstamo, por el que le cobran una tasa de interés de 8 % anual capitalizable trimestralmente. La empresa pagó las primeras 6 mensualidades, y el negocio ha ido tan bien, que a partir del séptimo mes, incrementó su pago en $ 8 000 al mes; de manera que en el mes 8, pagó la mensualidad normal más $ 16 000; en el mes 9 pagó la mensualidad normal más $ 24 000, etc. Antes de efectuar el pago 12, decidió liquidar todo el adeudo restante en una sola suma en ese momento. ¿A cuánto asciende este último pago en el mes 12, o ya pagó demasiado? Comente su respuesta.",
    objectives: ["Cuota contractual", "Liquidación", "Exceso"], notes: ["Se capitaliza 2 % por trimestre y se usa su tasa mensual equivalente."],
    input: {
      mode: "loan", paymentPeriod: "month", rate: { kind: "nominal", value: 0.08, period: "year", compounds: 4 },
      loan: { principal: 300000, term: 36, adjustments: [{ start: 7, count: 5, A1: 8000, G: 8000 }], settlement: { t: 12, timing: "before" } },
    },
  },
  {
    id: "c-6", title: "Préstamo con incremento fijo", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Una persona pide $ 8 000 prestados y acuerda pagarlos en 5 pagos. El segundo pago será mayor que el primero por $ 500; el tercero será mayor que el segundo por $ 500 y así sucesivamente. Si la tasa de interés es del 15 %, ¿cuál es el valor del primer pago?",
    objectives: ["A1"], notes: ["Se aplica el 15 % por intervalo de pago."],
    input: { mode: "simple", known: { P: 8000, G: 500, i: 0.15, n: 5 }, target: "A1" },
  },
  {
    id: "c-7", title: "Séptima cuota de un préstamo", page: 35, category: "Para clase", difficulty: "Intermedia",
    description: "Se han pedido prestados $ 3 800 a una tasa de interés de 9 % anual y se acuerda pagar cada fin de año, principiando un año después de hacer el préstamo, de forma que cada pago disminuya en $ 90 cada año, es decir, el segundo pago será menor que el primero por $ 90, el tercero menor que el segundo por $ 90, etc. Si se desea liquidar totalmente el préstamo en 7 años, ¿cuál será el pago al final del séptimo año?",
    objectives: ["Xn"], notes: [], input: simple({ P: 3800, G: -90, i: 0.09, n: 7 }, "Xn"),
  },
];
