import { describe, expect, it } from "vitest";
import { parseNumber } from "./numbers";
import { extractStatement, parseTable, tableInput } from "./imports";
import { shareSchema } from "./storage";
describe("entradas e intercambio", () => {
  it.each(["1.500,25","1500.25","1500,25","1,500.25"])("interpreta %s", value => expect(parseNumber(value)).toBe(1500.25));
  it("conserva vacío, cero, negativos y rechaza separadores inválidos", () => {
    expect(parseNumber("")).toBeUndefined(); expect(parseNumber("0")).toBe(0); expect(parseNumber("-12,5")).toBe(-12.5); expect(parseNumber("1.50,25")).toBeNaN();
    expect(parseNumber("1e-9")).toBe(1e-9); expect(parseNumber("1e+foo")).toBeNaN();
  });
  it("detecta el enunciado de depósitos sin inventar una tasa periódica", () => {
    const result=extractStatement("Una empresa deposita 1000 el primer año y aumenta sus depósitos en 250 cada año durante cinco años, a una tasa efectiva anual del 12%. Determine el valor presente.");
    expect(result.input.known).toEqual({A1:1000,G:250,n:5}); expect(result.input.rate?.value).toBe(.12); expect(result.input.target).toBe("P");
    expect(extractStatement("Tasa del 12% sin periodo").input.rate).toBeUndefined();
  });
  it("importa tablas con encabezados y comas decimales", () => {
    const result=parseTable("Periodo;Pago\n1;1.500,25\n2;1750,25", ";");
    expect(result.message).toContain("progresión aritmética"); expect(result.input.mode).toBe("segmented");
  });
  it("distingue capitalización y frecuencia de pagos", () => {
    const result=extractStatement("Primer pago de 1000, gradiente de 100, pagos mensual durante dos años, tasa nominal anual del 12% capitalizable mensual. Valor futuro.");
    expect(result.input.known?.n).toBe(24); expect(result.input.paymentPeriod).toBe("month");
    expect(result.input.rate).toMatchObject({kind:"nominal",period:"year",value:.12,compounds:12});
  });
  it("conserva extraordinarios explícitos y señala plazos ambiguos", () => {
    const result=extractStatement("Primer pago de 1000, gradiente de 250 cada año durante cinco años. Pago extraordinario de 500 en el periodo 3.");
    expect(result.input.mode).toBe("segmented");
    if (result.input.mode === "segmented") expect(result.input.segments[1]).toMatchObject({start:3,A1:500});
    expect(extractStatement("Durante cinco años sin frecuencia.").input.known?.n).toBeUndefined();
  });
  it("rechaza duplicados, fórmulas y excesos de filas", () => {
    expect(() => tableInput([[1,100],[1,200]])).toThrow("duplicado");
    expect(() => tableInput([[1,"=SUM(A1)"]])).toThrow("inválida");
    expect(() => tableInput(Array.from({length:101},(_,i)=>[i,10]))).toThrow("100");
  });
  it("valida la versión de intercambio y descarta resultados externos", () => {
    expect(shareSchema.safeParse({version:2,title:"x",input:{mode:"simple"}}).success).toBe(false);
    expect(shareSchema.parse({version:1,title:"x",input:{mode:"simple"},result:{P:123}})).not.toHaveProperty("result");
  });
});
