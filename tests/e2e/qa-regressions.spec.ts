import { expect, test } from "@playwright/test";

test("conserva escenarios al plegar las herramientas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probar ejemplo" }).click();
  await expect(page.getByTestId("metric-P")).toContainText("5.204,03");
  const toggle = page.getByRole("button", { name: "Herramientas del ejercicio" });
  await toggle.click();
  await page.getByRole("tab", { name: "Comparar y analizar" }).click();
  await page.getByRole("button", { name: "Duplicar actual como escenario" }).click();
  await page.locator("#scenario-0i").fill("8");
  await toggle.click();
  await toggle.click();
  await page.getByRole("tab", { name: "Comparar y analizar" }).click();
  await expect(page.locator("#scenario-0i")).toHaveValue("8");
});

test("permite recargar recursos tras recuperar la API", async ({ page }) => {
  await page.route("**/api/exercises", route => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "Ejercicios", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("No se pudo cargar");
  await page.unroute("**/api/exercises");
  await page.getByRole("button", { name: "Reintentar recurso" }).click();
  await expect(page.getByRole("button", { name: "Ingresos crecientes" })).toBeVisible();
});

test("invalida la sensibilidad pendiente al editar el intervalo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probar ejemplo" }).click();
  await expect(page.getByTestId("metric-P")).toContainText("5.204,03");
  await page.getByRole("button", { name: "Herramientas del ejercicio" }).click();
  await page.getByRole("tab", { name: "Comparar y analizar" }).click();
  await page.getByLabel("Mínimo", { exact: true }).fill("8");
  await page.getByLabel("Máximo", { exact: true }).fill("12");
  await page.getByLabel("Incremento", { exact: true }).fill("2");
  let released = false;
  await page.route("**/api/solve/batch", async route => {
    const response = await route.fetch();
    await new Promise(resolve => setTimeout(resolve, 800));
    await route.fulfill({ response }).catch(() => {});
    released = true;
  });
  const sent = page.waitForRequest("**/api/solve/batch");
  await page.getByRole("button", { name: "Analizar sensibilidad" }).click();
  await sent;
  await page.getByLabel("Máximo", { exact: true }).fill("20");
  await expect.poll(() => released).toBe(true);
  await expect(page.getByRole("img", { name: "Comparación de escenarios" })).toHaveCount(0);
});
