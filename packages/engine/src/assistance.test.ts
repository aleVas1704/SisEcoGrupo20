import { describe, expect, it } from "vitest";
import { solve, effectiveRate } from "./solver.ts";

describe("asistencia, trazabilidad y comprobaciones", () => {
  it("propone tasa o equivalencias para obtener P sin sugerir Xn redundante", () => {
    const result=solve({ mode:"simple",known:{ A1:1000,G:250,n:5 },target:"P" });
    const single=result.assistance!.filter(item => item.fields.length===1).map(item => item.fields[0]);
    expect(single).toEqual(expect.arrayContaining(["i","F","Ae"]));
    expect(single).not.toContain("Xn"); expect(single).not.toContain("S");
    expect(result.assistance!.find(item => item.fields[0]==="F")!.conditional).toBe(true);
  });
  it("no propone Ae como identificador de tasa de una serie uniforme", () => {
    const result=solve({ mode:"simple",known:{ A1:1000,G:0,n:5 },target:"P" });
    expect(result.assistance!.some(item => item.fields.length===1 && item.fields[0]==="Ae")).toBe(false);
  });
  it("no confunde P, F y Ae con restricciones lineales independientes", () => {
    const result=solve({ mode:"simple",known:{ i:.1,n:5,P:1000 },target:"G" });
    expect(result.assistance!.some(item => item.fields.every(key => ["F","Ae"].includes(key)))).toBe(false);
  });
  it("conserva dato original y enlaza el resultado a un paso ejecutado", () => {
    const result=solve({ mode:"simple",known:{ A1:1000,G:250,n:5,i:.12 } });
    expect(result.known).not.toHaveProperty("P");
    expect(result.trace!.P!.step).toBeGreaterThan(0);
    expect(result.steps.find(step => step.number===result.trace!.P!.step)!.outputs.P).toBe(result.derived.P);
    expect(result.verification.length).toBeGreaterThanOrEqual(6);
    expect(result.verification.every(check => check.passed)).toBe(true);
  });
  it("convierte duraciones personalizadas con capitalización compuesta", () => {
    expect(effectiveRate({ kind:"effective",value:.12,period:"custom",months:12 },"custom",2.5)).toBeCloseTo(1.12**(2.5/12)-1,12);
    expect(solve({mode:"simple",known:{},paymentPeriod:"custom"}).status).toBe("invalid");
  });
});
