import type { SolveRequest, SolveResponse } from "@ecoseries/contracts";
import { ENGINE_VERSION } from "@ecoseries/contracts";

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob), anchor = document.createElement("a");
  anchor.href = url; anchor.download = name; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function procedureText(result: SolveResponse) { return result.steps.map(step => `${step.number}. ${step.title}\n${step.explanation}\n${step.formula}\n${step.rearrangement}\n${step.substitution}\n${JSON.stringify(step.outputs)}`).join("\n\n"); }
export async function makeWorkbook(input: SolveRequest, result: SolveResponse, title: string, scenarios: { name: string; input: SolveRequest; result: SolveResponse }[] = []) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook(); workbook.creator = "EcoSeries " + ENGINE_VERSION; workbook.created = new Date();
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
  download(new Blob([new Uint8Array(data)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),"EcoSeries.xlsx");
}

export async function exportPdf(input: SolveRequest, result: SolveResponse, title: string, statement: string) {
  const [{ jsPDF }, { autoTable }, { toPng }, { default: katex }] = await Promise.all([import("jspdf"), import("jspdf-autotable"), import("html-to-image"), import("katex")]);
  const pdf = new jsPDF(); let y = 18;
  const line = (text: string, size = 10) => {
    pdf.setFontSize(size);
    const lines: string[] = pdf.splitTextToSize(text.replace(/[−–—]/g,"-").replace(/↔/g," / "), 178);
    for (const part of lines) { if (y > 276) { pdf.addPage(); y=18; } pdf.text(part,16,y); y+=size*.5; }
    y+=3;
  };
  const table = (head: string[], body: (string|number)[][]) => {
    autoTable(pdf, { head: [head], body, startY: y, margin: 16, styles: { fontSize: 8, overflow: "linebreak" }, rowPageBreak: "avoid", headStyles: { fillColor: [27,35,36] } });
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
      if (h > 250) throw new Error("La fórmula es demasiado grande para una página.");
      if (y+h > 278) { pdf.addPage(); y=18; }
      pdf.addImage(png,"PNG",16,y,w,h); y+=h+4;
    } finally { element.remove(); }
  };
  line("EcoSeries · Informe académico",18); line(title,13); line(new Date().toLocaleString("es-BO")+" · Motor "+ENGINE_VERSION);
  if (statement) line(statement);
  line("Datos originales",12); table(["Variable","Valor"],Object.entries(result.known).map(([key,value]) => [key,value]));
  line("Configuración",12); line("Modelo: "+input.mode+". Objetivo: "+input.target+". Periodicidad: "+(input.paymentPeriod ?? "por periodo"));
  if (input.rate) line("Tasa original: "+input.rate.value*100+"%. Tipo: "+input.rate.kind+". Periodo de cotización: "+input.rate.period);
  line("Resultados y variables deducidas",12); table(["Variable","Resultado"],Object.entries(result.metrics).map(([key,value]) => [key,value]));
  if (result.cashFlows.length) {
    const [{ init, use }, { BarChart }, { GridComponent }, { CanvasRenderer }] = await Promise.all([import("echarts/core"),import("echarts/charts"),import("echarts/components"),import("echarts/renderers")]);
    use([BarChart,GridComponent,CanvasRenderer]);
    const element=document.createElement("div"); element.style.cssText="position:fixed;left:-10000px;width:900px;height:350px"; document.body.appendChild(element);
    const chart=init(element);
    try {
      chart.setOption({ animation:false,backgroundColor:"#fff",grid:{left:80,right:25,top:30,bottom:40},xAxis:{type:"category",data:result.cashFlows.map(row=>row.t),axisLabel:{color:"#222"}},yAxis:{type:"value",axisLabel:{color:"#222"}},series:[{type:"bar",data:result.cashFlows.map(row=>row.payment),itemStyle:{color:"#26B9C9"}}] });
      if (y+75 > 278) { pdf.addPage(); y=18; } pdf.addImage(chart.getDataURL({type:"png",pixelRatio:2}),"PNG",16,y,178,70); y+=80;
    } finally { chart.dispose(); element.remove(); }
  }
  for (const step of result.steps) { line(step.number+". "+step.title,12); line(step.explanation); for (const formula of [step.formula,step.rearrangement,step.substitution]) await equation(formula); line("Resultado · "+JSON.stringify(step.outputs)); }
  line("Flujo y sumatorias",12);
  table(["Periodo","Pago","VP","VP acum.","VF","VF acum."],result.cashFlows.map(row => [row.t,...[row.payment,row.present,row.presentAccumulated,row.future,row.futureAccumulated].map(value => value === null ? "Pendiente" : value.toLocaleString("es-BO",{ maximumFractionDigits: 6 }))]));
  line("Advertencias y verificaciones",12);
  result.warnings.forEach(warning => line(warning.message));
  result.verification.forEach(check => line((check.passed ? "Verificado" : "Revisar")+" · "+check.label+" · "+check.actual+" / "+check.expected));
  if (!result.verification.length) line("Verificación parcial. No hay comprobaciones independientes ejecutadas para este resultado.");
  pdf.save("EcoSeries.pdf");
}
