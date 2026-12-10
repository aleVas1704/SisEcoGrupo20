import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
test("accesibilidad automatizada de inicio y herramientas", async ({page}) => {
  await page.goto("/");
  const check=async () => {
    const scan=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    expect(scan.violations.map(item=>({ id:item.id,impact:item.impact,nodes:item.nodes.map(node=>({target:node.target,summary:node.failureSummary})) }))).toEqual([]);
  };
  await check();
  await page.getByRole("button",{name:"Probar ejemplo"}).click();
  await expect(page.getByTestId("metric-P")).toContainText("5.204,03");
  await page.getByRole("button",{name:"Herramientas del ejercicio"}).click();
  await check();
  await page.getByRole("button",{name:"Mis ejercicios",exact:true}).click();
  await check();
});
for (const width of [390,768,1366]) test("herramientas utilizables a "+width+" px", async ({page}) => {
  await page.setViewportSize({width,height:844}); await page.goto("/");
  await page.getByRole("button",{name:"Probar ejemplo"}).click();
  await expect(page.getByTestId("metric-P")).toContainText("5.204,03");
  await page.getByRole("button",{name:"Herramientas del ejercicio"}).click();
  await page.getByRole("tab",{name:"Editar flujo",exact:true}).click();
  await expect(page.getByLabel("Seleccionar pago para editar")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.getByRole("tab",{name:"Editar flujo",exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:"artifacts/visual/herramientas-"+width+".png"});
  await page.getByLabel("Modo avanzado",{exact:true}).check();
  await page.getByRole("button",{name:"Árbol de resolución",exact:true}).click();
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await page.locator(".resolution-tree").scrollIntoViewIfNeeded();
  await page.screenshot({path:"artifacts/visual/arbol-"+width+".png"});
});
