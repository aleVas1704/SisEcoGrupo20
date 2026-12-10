import { expect, test } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

test("demo, cálculo en tiempo real, tabla, gráfica y procedimiento guiado", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  const first = page.getByLabel("Primer pago", { exact: true });
  const rate = page.getByLabel("Tasa efectiva (%)", { exact: true });
  for (const input of await page.locator(".input-wrap input").all()) await expect(input).toHaveValue("");
  await page.getByRole("button", { name: "Probar ejemplo" }).click();
  await expect(first).toHaveValue("1000");
  await expect(rate).toHaveValue("12");
  await expect(page.getByTestId("metric-P")).toContainText("5.204,03");
  await expect(page.getByRole("img", { name: "Diagrama de flujo de efectivo" })).toBeVisible();
  await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(6);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "artifacts/visual/ecoseries-demostracion.png", fullPage: true });
  await page.getByRole("button", { name: "Resolución guiada" }).click();
  await expect(page.getByRole("heading", { name: /Paso 1 de/ })).toBeVisible();
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Paso 2 de/ })).toBeVisible();
  await page.getByRole("button", { name: "Reiniciar procedimiento" }).click();
  await expect(page.getByRole("heading", { name: /Paso 1 de/ })).toBeVisible();
  await first.fill("2000");
  await expect(page.getByTestId("metric-P")).toContainText("8.808,81");
  await expect(first).toBeFocused();
  await page.getByRole("button", { name: "Limpiar datos" }).click();
  await expect(first).toHaveValue("");
  await expect(page.getByTestId("metric-P")).toHaveText("—");
  expect(errors).toEqual([]);
});

test("ayuda con teclado, biblioteca, fórmulas y paletas", async ({ page }) => {
  await page.goto("/");
  const help = page.getByRole("button", { name: "Información sobre Primer pago" });
  await help.focus();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await help.press("Enter");
  await expect(page.getByRole("dialog").getByRole("heading", { name: "A1 · Primer pago" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Paleta" }).click();
  await page.getByRole("button", { name: "Crema / azul" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "copper");
  await page.getByRole("button", { name: "Fórmulas", exact: true }).click();
  await expect(page.getByRole("dialog").locator(".katex").first()).toBeVisible();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page.getByRole("button", { name: "Ejercicios", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Compra a cuotas decrecientes" })).toBeVisible();
  await dialog.getByRole("button", { name: "Plazo entero y tasa mensual" }).click();
  await dialog.getByRole("button", { name: "Cargar datos", exact: true }).click();
  await expect(page.getByText("Límite de búsqueda", { exact: true })).toBeVisible();
  await expect(page.getByText(/Aproximación/)).toHaveCount(2);
  await expect(page.getByLabel("Número de pagos", { exact: true })).toHaveValue("");
});

test("descarta respuestas antiguas y conserva la edición ante fallos", async ({ page }) => {
  await page.goto("/");
  const first = page.getByLabel("Primer pago", { exact: true });
  await page.route("**/api/solve", async route => {
    const value = route.request().postDataJSON().known.A1;
    if (value === 100) {
      await new Promise(resolve => setTimeout(resolve, 650));
      await route.fulfill({ json: { status: "solved" } }).catch(() => {});
    } else {
      await route.abort();
    }
  });
  const starts = page.waitForRequest(request => request.url().endsWith("/api/solve"));
  await first.fill("100");
  await starts;
  await first.fill("333");
  await expect(page.getByRole("alert")).toContainText("Sin conexión");
  await expect(first).toHaveValue("333");
  await expect(page.getByTestId("metric-P")).toHaveText("—");
});

test("construye una serie diferida con resolución manual", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Modo avanzado", { exact: true }).check();
  await page.getByLabel("Tiempo real", { exact: true }).uncheck();
  await page.getByLabel("Modelo", { exact: true }).selectOption("segmented");
  await page.getByLabel("Tasa efectiva (%)", { exact: true }).fill("10");
  await page.getByLabel("Horizonte", { exact: true }).fill("3");
  await page.getByLabel("Fecha focal", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Tramos de pagos", exact: true }).click();
  await page.getByRole("button", { name: "Agregar tramo", exact: true }).click();
  await page.getByLabel("Periodo inicial", { exact: true }).fill("2");
  await page.getByLabel("Cantidad de pagos", { exact: true }).fill("2");
  await page.getByLabel("Primer importe", { exact: true }).fill("100");
  await page.getByLabel("Gradiente (0 si es fijo)", { exact: true }).fill("10");
  await expect(page.getByTestId("metric-F")).toHaveText("—");
  await page.locator("form.solver-form").getByRole("button", { name: "Resolver", exact: true }).click();
  await expect(page.getByTestId("metric-F")).toContainText("220,00");
  await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(4);
});

for (const [name, width, height] of [
  ["desktop", 1366, 768], ["laptop", 1024, 768], ["tablet", 768, 1024], ["mobile", 390, 844],
] as const) {
  test("interfaz sin desbordamiento en " + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /El valor del dinero/ })).toBeVisible();
    const sizes = await page.evaluate(() => ({ viewport: innerWidth, width: document.documentElement.scrollWidth }));
    expect(sizes.width).toBeLessThanOrEqual(sizes.viewport);
    if (name === "desktop" || name === "mobile") {
      await page.screenshot({ path: "artifacts/visual/ecoseries-" + name + ".png", fullPage: true });
      await page.goto(pathToFileURL(resolve("references/approved-interface.html")).href);
      await page.screenshot({ path: "artifacts/visual/referencia-" + name + ".png", fullPage: true });
    }
  });
}
