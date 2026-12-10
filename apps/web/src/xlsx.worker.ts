/// <reference lib="webworker" />
import ExcelJS from "exceljs";
self.onmessage = async (event: MessageEvent<ArrayBuffer>) => {
  try {
    const workbook=new ExcelJS.Workbook();
    await workbook.xlsx.load(event.data);
    const sheet=workbook.worksheets[0];
    if (!sheet || sheet.rowCount>101 || sheet.columnCount>2) throw new Error("La primera hoja debe tener hasta 100 pagos y una o dos columnas.");
    const rows: unknown[][]=[];
    sheet.eachRow(row => {
      const values=(row.values as unknown[]).slice(1);
      if (values.some(value => typeof value==="object" && value!==null)) throw new Error("Convierte fórmulas, fechas y enlaces en valores numéricos antes de importar.");
      rows.push(values);
    });
    self.postMessage({ rows });
  } catch (error) { self.postMessage({ error: (error as Error).message }); }
};
