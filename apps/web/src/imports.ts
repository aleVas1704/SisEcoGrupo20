import Papa from "papaparse";
import { periods, solveRequestSchema, type PaymentPeriod, type SolveInput, type VariableKey } from "@ecoseries/contracts";
import { parseNumber } from "./numbers";

export function tableInput(rows: unknown[][]) {
  const clean = rows.filter(row => row.some(cell => String(cell ?? "").trim()));
  if (!clean.length) throw new Error("La tabla está vacía.");
  if (/^(periodo|período|pago|importe)$/i.test(String(clean[0]![0]).trim())) clean.shift();
  if (!clean.length || clean.length > 100) throw new Error("Importa entre 1 y 100 pagos.");
  const periods = new Set<number>();
  const payments = clean.map((row,index) => {
    if (row.length < 1 || row.length > 2) throw new Error("Usa una columna de importes o dos columnas de periodo e importe.");
    const t = row.length === 1 ? index+1 : parseNumber(String(row[0] ?? ""));
    const value = parseNumber(String(row.at(-1) ?? ""));
    if (t === undefined || !Number.isInteger(t) || t < 0 || t > 600 || value === undefined || !Number.isFinite(value)) throw new Error("Fila " + (index+1) + " inválida. Revisa periodo e importe.");
    if (periods.has(t)) throw new Error("El periodo " + t + " está duplicado. Combina los importes explícitamente antes de importar.");
    periods.add(t); return { t, value };
  }).sort((a,b) => a.t-b.t);
  const g = payments.length > 1 ? payments[1]!.value-payments[0]!.value : 0;
  const arithmetic = payments.every((p,j) => p.t === payments[0]!.t+j && Math.abs(p.value-payments[0]!.value-j*g) < 1e-8);
  const input = solveRequestSchema.parse({ mode: "segmented", known: {}, target: "all", focal: 0, horizon: Math.max(...payments.map(p => p.t)), segments: payments.map(p => ({ start: p.t, count: 1, A1: p.value, G: 0 })) });
  return { input, message: arithmetic ? "Pagos en progresión aritmética. Se conservarán sus fechas." : "Los pagos no forman una progresión aritmética. Se importarán como flujo combinado." };
}
export function parseTable(text: string, delimiter: string) {
  if (text.length > 100000) throw new Error("La tabla supera los 100 KB.");
  const parsed = Papa.parse<string[]>(text, { delimiter, skipEmptyLines: "greedy" });
  if (parsed.errors.length) throw new Error("Revisa las comillas y los separadores de la tabla.");
  return tableInput(parsed.data);
}

export function extractStatement(text: string): { input: SolveInput; message: string } {
  const source = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const known: Partial<Record<VariableKey, number>> = {};
  const warnings: string[] = [];
  const number = "([+-]?\\d[\\d.,]*)";
  function detect(key: VariableKey, patterns: string[]) {
    const matches = patterns.flatMap(pattern => [...source.matchAll(new RegExp(pattern,"g"))].map(match => parseNumber(match[1]))).filter(value => value !== undefined && Number.isFinite(value));
    if (new Set(matches).size > 1) warnings.push("Hay valores ambiguos para " + key + ".");
    else if (matches[0] !== undefined) known[key] = matches[0];
  }
  detect("A1", ["primer (?:pago|deposito)(?: de| es| =)?:?\\s*"+number, "deposita\\s+"+number+"\\s+el primer"]);
  detect("G", ["(?:aumenta|incrementa)(?: sus depositos)?(?: en| de)?\\s+"+number, "gradiente(?: de| =)?\\s*"+number]);
  const decrease=source.match(new RegExp("(?:disminuye|decrece|reduce)(?: sus (?:depositos|pagos))?(?: en| de)?\\s+"+number));
  if (decrease) { if (known.G !== undefined) { delete known.G; warnings.push("Se describen aumentos y disminuciones. Confirma los tramos."); } else known.G=-Math.abs(parseNumber(decrease[1])!); }
  detect("Xn", ["ultimo pago(?: de| =)?\\s*"+number]);
  detect("n", ["(?:durante|numero de pagos:?|n\\s*=)\\s*"+number]);
  const words: Record<string,number> = { uno:1, dos:2, tres:3, cuatro:4, cinco:5, seis:6, siete:7, ocho:8, nueve:9, diez:10, doce:12 };
  const duration = source.match(/durante\s+(uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce)\s+(anos|meses|pagos)/);
  if (duration) known.n = words[duration[1]!]!;
  const rates = [...source.matchAll(/([+-]?\d[\d.,]*)\s*%/g)];
  const input: SolveInput = { mode: "simple", known, target: "all" };
  const targets = ([["valor presente","P"],["valor futuro","F"],["anualidad equivalente","Ae"],["suma de pagos","S"]] as const).filter(([phrase]) => source.includes(phrase));
  if (targets.length === 1) input.target = targets[0]![1];
  const frequency: Record<string,PaymentPeriod> = { mensual:"month",mes:"month",bimestral:"bimonth",bimestre:"bimonth",trimestral:"quarter",trimestre:"quarter",cuatrimestral:"fourMonth",cuatrimestre:"fourMonth",semestral:"semester",semestre:"semester",anual:"year",ano:"year" };
  const names=Object.keys(frequency).join("|");
  const paymentFrequency=source.match(new RegExp("(?:cada|pagos|depositos)\\s+("+names+")"));
  if (paymentFrequency) input.paymentPeriod=frequency[paymentFrequency[1]!]!;
  const rateDefinition=source.match(new RegExp("tasa\\s+(efectiva|nominal|continua)\\s+("+names+")"));
  if (rates.length===1 && rateDefinition) {
    const kind=rateDefinition[1]==="nominal" ? "nominal" : rateDefinition[1]==="continua" ? "continuous" : "effective";
    const period=frequency[rateDefinition[2]!]!;
    const capitalization=source.match(new RegExp("(?:capitalizable|capitalizacion)\\s+("+names+")"));
    const compounds=capitalization ? periods[period]/periods[frequency[capitalization[1]!]!] : undefined;
    if (kind !== "nominal" || compounds !== undefined && Number.isInteger(compounds) && compounds>=1) input.rate={ kind,period,value:parseNumber(rates[0]![1])!/100,...(compounds===undefined ? {} : {compounds}) };
    else warnings.push("Falta la frecuencia de capitalización nominal.");
  } else if (rates.length) warnings.push("Confirma el tipo, periodo y capitalización de la tasa en el formulario avanzado.");
  const term=source.match(/durante\s+(\d+|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce)\s+(anos|meses|pagos)/);
  if (term) {
    const length=words[term[1]!] ?? Number(term[1]);
    if (term[2]==="pagos") known.n=length;
    else if (input.paymentPeriod) {
      const n=length*(term[2]==="anos" ? 12 : 1)/periods[input.paymentPeriod];
      if (Number.isInteger(n)) known.n=n; else { delete known.n; warnings.push("La duración no contiene un número entero de pagos."); }
    } else { delete known.n; warnings.push("Confirma la periodicidad de los pagos para interpretar la duración."); }
  }
  if (input.rate && !input.paymentPeriod) warnings.push("Falta la periodicidad de pagos. Complétala antes de cargar la tasa.");
  const extraordinary=[...source.matchAll(new RegExp("pago extraordinario(?: de)?\\s+"+number+"\\s+(?:en el (?:periodo|ano|mes))\\s+(\\d+)","g"))];
  if (extraordinary.length) {
    const { A1,G,n }=known;
    if (A1!==undefined && G!==undefined && n!==undefined) {
      const segmented: SolveInput={...input,mode:"segmented",known:{},horizon:n,focal:0,segments:[{start:1,count:n,A1,G},...extraordinary.map(match=>({start:Number(match[2]),count:1,A1:parseNumber(match[1])!,G:0}))]};
      return { input:segmented,message:"Se detectó una serie y pagos extraordinarios. Confirma posiciones y unidades. "+warnings.join(" ") };
    }
    warnings.push("Se detectaron pagos extraordinarios. Completa la serie y sus fechas manualmente.");
  }
  if (/difiere|anticipad/.test(source)) warnings.push("Este enunciado contiene condiciones temporales que requieren revisión manual.");
  if (!Object.keys(known).length) warnings.push("No se identificaron datos suficientes. Continúa mediante el formulario.");
  return { input, message: "Extracción por patrones. Confirma los datos antes de cargar. " + warnings.join(" ") };
}
