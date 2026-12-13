import { expect, test, type Page } from "@playwright/test";
import { exercises } from "@ecoseries/catalog";
import type { SolveResponse, SolveInput } from "@ecoseries/contracts";
import { references, valueAt } from "../fixtures/catalog-reference";

async function resultFrom(page: Page, action: () => Promise<void>) {
  const pending = page.waitForResponse(response => response.url().endsWith("/api/solve") && response.request().method() === "POST");
  await action();
  const response = await pending;
  expect(response.ok()).toBe(true);
  return await response.json() as SolveResponse;
}

for (const exercise of exercises) {
  test("catálogo por interfaz · " + exercise.id, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    await page.getByRole("button", { name: "Ejercicios", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: exercise.title }).click();
    const result = await resultFrom(page, () => page.getByRole("button", { name: "Cargar datos", exact: true }).click());
    expect(result.status).toBe(exercise.id === "c-3" ? "search_limit" : "solved");
    if (exercise.id === "c-3") {
      expect(result.alternatives.map(item => item.values.n)).toEqual([24,25]);
      await expect(page.getByLabel("Número de pagos", { exact: true })).toHaveValue("");
    } else {
      for (const [key, value] of Object.entries(references[exercise.id]!())) {
        expect(result.metrics[key as keyof SolveResponse["metrics"]]).toBeCloseTo(value, 7);
      }
      expect(result.verification.every(check => check.passed)).toBe(true);
      await expect(page.getByRole("img", { name: "Diagrama de flujo de efectivo" })).toBeVisible();
      for (const key of ["P","F","Ae"] as const) {
        if (result.metrics[key] !== undefined) await expect(page.getByTestId("metric-" + key)).toContainText(new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(result.metrics[key]!));
      }
    }
    expect(errors).toEqual([]);
  });
}

const cases: { name: string; input: SolveInput; status: string }[] = [
  { name: "vacío", input: {mode:"simple",known:{}}, status:"insufficient" },
  { name: "insuficiente", input: {mode:"simple",known:{A1:1000},target:"P"}, status:"partial" },
  { name: "tasa cero", input: {mode:"simple",known:{A1:1000,G:200,i:0,n:5}}, status:"solved" },
  { name: "uniforme", input: {mode:"simple",known:{A1:1000,G:0,i:.1,n:5}}, status:"solved" },
  { name: "contradicción", input: {mode:"simple",known:{A1:1000,G:200,n:5,Xn:2500}}, status:"inconsistent" },
  { name: "dos pagos y plazo", input: {mode:"simple",known:{A1:30000,Xn:10000,i:.0927},payments:[{t:2,value:28000}]}, status:"solved" },
  { name: "tasa negativa", input: {mode:"simple",known:{A1:1000,G:200,i:-.05,n:5}}, status:"solved" },
  { name: "tasa casi cero", input: {mode:"simple",known:{A1:1000,G:200,i:1e-10,n:5}}, status:"solved" },
  { name: "pagos negativos", input: {mode:"simple",known:{A1:-1000,G:-200,i:.1,n:5}}, status:"solved" },
  { name: "600 periodos", input: {mode:"simple",known:{A1:1000,G:200,i:.01,n:600}}, status:"solved" },
];
for (const item of cases) test("caso por formulario importado · " + item.name, async ({page}) => {
  await page.goto("/");
  await page.getByRole("button", {name:"Herramientas del ejercicio"}).click();
  await page.getByLabel("Formato de importación").selectOption("json");
  await page.getByLabel("Contenido a importar").fill(JSON.stringify({version:1,title:item.name,input:item.input}));
  await page.getByRole("button", {name:"Revisar datos detectados"}).click();
  const result = await resultFrom(page, async () => {
    await page.getByRole("button", {name:"Confirmar importación"}).click();
    if (item.name === "vacío") await page.locator("form.solver-form").getByRole("button", {name:"Resolver",exact:true}).click();
  });
  expect(result.status).toBe(item.status);
  if (result.status === "solved") {
    const v = {...result.known,...result.derived};
    const A1=v.A1!, G=v.G!, i=v.i!, n=v.n!;
    const P=valueAt(A1,G,i,n,0), F=valueAt(A1,G,i,n,n);
    expect(result.metrics.P).toBeCloseTo(P,5);
    expect(result.metrics.F).toBeCloseTo(F,4);
    expect(result.metrics.Ae).toBeCloseTo(P/valueAt(1,0,i,n,0),6);
    expect(result.metrics.S).toBeCloseTo(n*(2*A1+(n-1)*G)/2,6);
    expect(result.metrics.Xn).toBeCloseTo(A1+(n-1)*G,6);
    if(item.name === "600 periodos") await expect(page.getByRole("table").first().locator("tbody tr")).toHaveCount(601);
  }
});
