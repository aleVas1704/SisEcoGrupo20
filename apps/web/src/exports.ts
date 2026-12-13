import type { SolveRequest, SolveResponse } from "@ecoseries/contracts";
import { ENGINE_VERSION } from "@ecoseries/contracts";
import { periodLabels } from "./shared";
import { preference } from "./storage";

function reportSections(input: SolveRequest, result: SolveResponse) {
  const currency = preference("currency", "$");
  const period = input.paymentPeriod ? periodLabels[input.paymentPeriod] : "por periodo";
  const monetary = new Set(["A1","G","P","F","Ae","Xn","S","payment","present","future","presentAccumulated","futureAccumulated","opening","interest","amortization","closing","principal","installment","settlement","excess","focalValue","price","increment"]);
  const times = new Set(["n","t","start","count","term","horizon","focal"]);
  function rows(value: unknown, path = ""): string[][] {
    if (value == null || value === "") return [];
    if (typeof value === "object") return Object.entries(value).flatMap(([key,item]) => rows(item,path ? path+"."+key : key));
    const key = path.split(".").at(-1)!;
    const unit = typeof value !== "number" ? "" : key === "i" ? "fracción efectiva por pago" : path.startsWith("rate.") && key === "value" ? "fracción de tasa cotizada" : key === "months" || key === "paymentMonths" ? "meses" : monetary.has(key) || /payments\.\d+\.value$/.test(path) ? currency : times.has(key) ? "periodos / pagos" : key === "discount" ? "factor sin unidad" : "";
    return [[path,String(value),unit]];
  }
  return [
    { title: "Datos originales y configuración", rows: rows(input) },
    { title: "Variables conocidas", rows: rows(result.known) },
    { title: "Variables deducidas", rows: rows(result.derived) },
    { title: "Resultados finales", rows: rows(result.metrics) },
    { title: "Estado y alcance", rows: rows({ estado: result.status, periodicidad: period, moneda: currency, pendientes: result.missing, limites: result.limits }) },
    { title: "Alternativas", rows: rows(result.alternatives) },
    { title: "Datos faltantes y sugerencias", rows: rows(result.assistance) },
  ].filter(section => section.rows.length);
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob), anchor = document.createElement("a");
  anchor.href = url; anchor.download = name; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export async function makeWorkbook(input: SolveRequest, result: SolveResponse, title: string, scenarios: { name: string; input: SolveRequest; result: SolveResponse }[] = []) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook(); workbook.creator = "SisEco " + ENGINE_VERSION; workbook.created = new Date();
  function sheet(name: string, header: string[], rows: (string | number | null)[][]) {
    const page = workbook.addWorksheet(name); page.addRow(header); page.addRows(rows);
    page.views = [{ state: "frozen", ySplit: 1 }];
    page.getRow(1).font = { bold: true, color: { argb: "FF111718" } };
    page.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8C522" } };
    page.columns.forEach(column => { column.width = 24; });
    page.eachRow(row => row.eachCell(cell => { if (typeof cell.value === "number") cell.numFmt = "#,##0.000000;[Red](#,##0.000000)"; else cell.alignment = { wrapText: true, vertical: "top" }; }));
    return page;
  }
  sheet("Datos", ["Dato", "Valor"], [["Título",title],["Motor",ENGINE_VERSION],["Fecha",new Date().toISOString()], ...Object.entries(result.known), ["Entrada JSON",JSON.stringify(input)]]);
  sheet("Resultados",["Variable","Resultado"],Object.entries(result.metrics));
  const flows = sheet("Flujo de efectivo",["Periodo","Pago","Factor","VP","VF"],result.cashFlows.map(row => [row.t,row.payment,row.discount,row.present,row.future]));
  flows.getColumn(1).numFmt = "0";
  const sums = sheet("Sumatorias",["Periodo","VP acumulado","VF acumulado"],result.cashFlows.map(row => [row.t,row.presentAccumulated,row.futureAccumulated]));
  result.cashFlows.forEach((row,index) => {
    const n = index+2;
    if (row.presentAccumulated !== null) sums.getCell(n,2).value = { formula: `SUM('Flujo de efectivo'!D$2:D${n})`, result: row.presentAccumulated };
    if (row.futureAccumulated !== null) sums.getCell(n,3).value = { formula: `SUM('Flujo de efectivo'!E$2:E${n})`, result: row.futureAccumulated };
  });
  sheet("Procedimiento",["Paso","Regla","Explicación","Fórmula LaTeX","Despeje","Sustitución"],result.steps.map(step => [step.number,step.ruleId,step.explanation,step.formula,step.rearrangement,step.substitution]));
  sheet("Verificación",["Comprobación","Esperado","Obtenido","Tolerancia","Estado"],result.verification.map(check => [check.label,check.expected,check.actual,check.tolerance,check.passed ? "Verificado" : "Revisar"]));
  if (scenarios.length) sheet("Comparación",["Escenario","Variable","Valor","Diferencia absoluta","Diferencia porcentual","Entrada JSON"],scenarios.flatMap(scenario => (["P","F","Ae","S"] as const).map(key => {
    const value=scenario.result.metrics[key],base=scenarios[0]!.result.metrics[key];
    return [scenario.name,key,value??null,value===undefined || base===undefined ? null : value-base,value===undefined || !base ? null : (value-base)/Math.abs(base),JSON.stringify(scenario.input)];
  })));
  return workbook;
}
export async function exportExcel(input: SolveRequest, result: SolveResponse, title: string, scenarios: { name: string; input: SolveRequest; result: SolveResponse }[] = []) {
  const workbook = await makeWorkbook(input,result,title,scenarios);
  const data = await workbook.xlsx.writeBuffer();
  download(new Blob([new Uint8Array(data)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),"SisEco.xlsx");
}

export async function exportPdf(input: SolveRequest, result: SolveResponse, title: string, statement: string) {
  const [{ jsPDF }, { autoTable }, { toPng }, { default: katex }] = await Promise.all([import("jspdf"), import("jspdf-autotable"), import("html-to-image"), import("katex")]);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" }); let y = 26;
  const line = (text: string, size = 10) => {
    pdf.setFontSize(size);
    pdf.setFont("helvetica",size >= 12 ? "bold" : "normal");
    pdf.setTextColor(17,23,24);
    const lines: string[] = pdf.splitTextToSize(text.replace(/[−–—]/g,"-").replace(/↔/g," / "), 178);
    for (const part of lines) { if (y > 272) { pdf.addPage(); y=26; } pdf.text(part,16,y); y+=size*.5; }
    y+=3;
  };
  const table = (head: string[], body: (string|number)[][]) => {
    if (!body.length) return;
    if (y > 250) { pdf.addPage(); y=26; }
    autoTable(pdf, { head: [head], body, startY: y, margin: {left:16,right:16,top:26,bottom:24}, styles: { font: "helvetica", fontSize: 9, overflow: "linebreak", textColor: [17,23,24], cellPadding: 3 }, rowPageBreak: "avoid", headStyles: { fillColor: [248,197,34], textColor: [17,23,24], fontStyle: "bold" }, alternateRowStyles: {fillColor:[255,255,255]} });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY+8;
  };
  const equation = async (latex: string) => {
    if (!latex) return;
    const element = document.createElement("div");
    element.className = "report-formula";
    element.style.cssText = "position:fixed;left:-10000px;top:0;background:white;color:black;padding:12px;width:max-content;font-size:18px;";
    element.innerHTML = katex.renderToString(latex, { throwOnError: true, trust: false, output: "html" });
    document.body.appendChild(element);
    try {
      await document.fonts.ready;
      const width=element.scrollWidth, height=element.scrollHeight;
      const png = await toPng(element,{ pixelRatio: 2, backgroundColor: "white", style: { position: "static", left: "0", top: "0" } });
      const w = Math.min(178,width*.23), h = height*w/width;
      if (h > 246) throw new Error("La fórmula es demasiado grande para una página.");
      if (y+h > 272) { pdf.addPage(); y=26; }
      pdf.addImage(png,"PNG",16,y,w,h); y+=h+4;
    } finally { element.remove(); }
  };
  line("SisEco · Informe académico",18); line(title,13); line(new Date().toLocaleString("es-BO")+" · Motor "+ENGINE_VERSION);
  if (statement) line(statement);
  for (const section of reportSections(input,result)) { line(section.title,12); table(["Dato","Valor","Unidad"],section.rows); }
  line("Configuración",12); line("Modelo: "+({simple:"Gradiente simple",segmented:"Flujo combinado",loan:"Préstamo"}[input.mode])+". Objetivo: "+(input.target === "all" ? "Todas las variables" : input.target)+". Periodicidad: "+(input.paymentPeriod ? periodLabels[input.paymentPeriod] : "por periodo"));
  if (input.rate) line("Tasa original: "+input.rate.value*100+"%. Tipo: "+({effective:"efectiva",nominal:"nominal",continuous:"continua"}[input.rate.kind])+". Periodo de cotización: "+periodLabels[input.rate.period]);
  if (result.cashFlows.length) {
    const { printChart } = await import("./printChart");
    if (y+75 > 272) { pdf.addPage(); y=26; }
    pdf.addImage(printChart(result.cashFlows),"PNG",16,y,178,70); y+=80;
  }
  for (const step of result.steps) { line(step.number+". "+step.title,12); line(step.explanation); if (step.inputs.length) line("Datos utilizados: "+step.inputs.join(", ")); for (const formula of [step.formula,step.rearrangement,step.substitution]) await equation(formula); line("Resultado · "+Object.entries(step.outputs).map(([key,value])=>key+" = "+value).join("; ")); if (step.method) line("Método numérico: "+JSON.stringify(step.method)); }
  line("Flujo y sumatorias",12);
  table(["Periodo","Pago","VP","VP acum.","VF","VF acum."],result.cashFlows.map(row => [row.t,...[row.payment,row.present,row.presentAccumulated,row.future,row.futureAccumulated].map(value => value === null ? "Pendiente" : value.toLocaleString("es-BO",{ maximumFractionDigits: 6 }))]));
  const ledger = result.cashFlows.filter(row=>row.opening !== undefined);
  if (ledger.length) { line("Amortización ("+preference("currency","$")+")",12); table(["Periodo","Saldo inicial","Interés","Amortización","Saldo final"],ledger.map(row=>[row.t,row.opening ?? "",row.interest ?? "",row.amortization ?? "",row.closing ?? ""])); }
  line("Advertencias y verificaciones",12);
  result.warnings.forEach(warning => line(warning.message));
  result.verification.forEach(check => line((check.passed ? "Verificado" : "Revisar")+" · "+check.label+" · "+check.actual+" / "+check.expected));
  if (!result.verification.length) line("Verificación parcial. No hay comprobaciones independientes ejecutadas para este resultado.");
  const pages = pdf.getNumberOfPages();
  for (let page=1; page<=pages; page++) {
    pdf.setPage(page);
    pdf.setFont("helvetica","bold"); pdf.setFontSize(9); pdf.setTextColor(17,23,24);
    pdf.text("SisEco",16,13);
    pdf.setFont("helvetica","normal"); pdf.setFontSize(8);
    pdf.text("Ingeniería Económica",194,13,{align:"right"});
    pdf.setDrawColor(38,185,201); pdf.setLineWidth(.4); pdf.line(16,17,194,17);
    pdf.line(16,280,194,280);
    pdf.text("Informe académico · Motor "+ENGINE_VERSION,16,287);
    pdf.text("Página "+page+" de "+pages,194,287,{align:"right"});
  }
  pdf.save("SisEco.pdf");
}
