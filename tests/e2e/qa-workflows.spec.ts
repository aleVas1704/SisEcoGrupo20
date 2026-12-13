import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import ExcelJS from "exceljs";

test("biblioteca personal: renombrar, duplicar, buscar, cancelar y eliminar copia", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Probar ejemplo"}).click();
  await expect(page.getByTestId("metric-P")).toContainText("5.204,03");
  await page.getByRole("button",{name:"Mis ejercicios",exact:true}).click();
  const dialog=page.getByRole("dialog");
  await dialog.getByLabel("Nombre del ejercicio").fill("QA temporal");
  await dialog.getByRole("button",{name:"Guardar ejercicio actual"}).click();
  await expect(dialog.getByText("QA temporal",{exact:true})).toBeVisible();
  await dialog.getByLabel("Nombre del ejercicio").fill("QA renombrado");
  await dialog.getByRole("button",{name:"Renombrar",exact:true}).click();
  await expect(dialog.getByText("QA renombrado",{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:"Duplicar",exact:true}).click();
  await dialog.getByLabel("Buscar mis ejercicios").fill("copia");
  await expect(dialog.getByText("QA renombrado · copia",{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:"Eliminar",exact:true}).click();
  await dialog.getByRole("button",{name:"Cancelar",exact:true}).click();
  await expect(dialog.getByText("QA renombrado · copia",{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:"Eliminar",exact:true}).click();
  await dialog.getByRole("button",{name:"Confirmar eliminación",exact:true}).click();
  await expect(dialog.getByText("QA renombrado · copia",{exact:true})).toHaveCount(0);
  await dialog.getByLabel("Buscar mis ejercicios").fill("");
  await expect(dialog.getByText("QA renombrado",{exact:true})).toBeVisible();
});

test("CSV con vista previa y Excel descargado conserva números y sumatorias", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Herramientas del ejercicio"}).click();
  await page.getByLabel("Importar archivo CSV XLSX o JSON").setInputFiles({name:"pagos.csv",mimeType:"text/csv",buffer:Buffer.from("Periodo\tPago\n1\t100\n2\t150\n3\t200")});
  await expect(page.getByRole("button",{name:"Confirmar importación"})).toBeVisible();
  await expect(page.getByLabel("Primer pago",{exact:true})).toHaveValue("");
  await page.getByRole("button",{name:"Confirmar importación"}).click();
  await page.getByLabel("Tasa efectiva (%)",{exact:true}).fill("0");
  await expect(page.getByTestId("metric-P")).toContainText("450,00");
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Exportar Excel",exact:true}).click();
  const file=await download;
  await file.saveAs("artifacts/exports/QA-flujos.xlsx");
  const workbook=new ExcelJS.Workbook();
  await workbook.xlsx.readFile((await file.path())!);
  const flows=workbook.getWorksheet("Flujo de efectivo")!;
  expect(flows.getCell("B3").value).toBe(100);
  expect(flows.getCell("B5").value).toBe(200);
  expect(workbook.getWorksheet("Sumatorias")!.getCell("B5").value).toEqual({formula:"SUM('Flujo de efectivo'!D$2:D5)",result:450});
});

for (const [width,height] of [[1920,1080],[1366,768],[1024,768],[768,1024],[390,844]]) test(`captura QA ${width}x${height}`, async ({page}) => {
  await page.setViewportSize({width:width!,height:height!});
  await page.goto("/");
  await page.screenshot({path:`artifacts/visual/qa-inicio-${width}.png`});
  await page.getByRole("button",{name:"Probar ejemplo"}).click();
  await expect(page.getByTestId("metric-P")).toContainText("5.204,03");
  await page.getByLabel("Modo avanzado",{exact:true}).check();
  await page.getByRole("button",{name:"Árbol de resolución",exact:true}).click();
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await page.locator(".resolution-tree").scrollIntoViewIfNeeded();
  await page.screenshot({path:`artifacts/visual/qa-arbol-${width}.png`});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width!);
  await page.getByRole("button",{name:"Herramientas del ejercicio"}).click();
  await page.getByRole("tab",{name:"Importar y exportar"}).scrollIntoViewIfNeeded();
  await page.screenshot({path:`artifacts/visual/qa-herramientas-${width}.png`});
  if(width===1366) {
    const scan=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();
    expect(scan.violations.map(item=>({id:item.id,nodes:item.nodes.map(node=>node.target)}))).toEqual([]);
  }
});
