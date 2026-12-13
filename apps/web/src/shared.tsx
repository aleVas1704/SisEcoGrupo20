import { lazy, Suspense, useEffect, useState } from "react";
import { Card } from "react-bootstrap";
const MathFormula = lazy(() => import("./MathFormula"));
import type { PaymentPeriod, VariableKey } from "@ecoseries/contracts";

export const labels: Record<VariableKey, string> = {
  A1: "Primer pago", G: "Gradiente", i: "Tasa efectiva", n: "Número de pagos",
  P: "Valor presente", F: "Valor futuro", Ae: "Anualidad equivalente", Xn: "Último pago", S: "Suma sin interés",
};
export const periodLabels: Record<PaymentPeriod, string> = {
  month: "Mensual", bimonth: "Bimestral", quarter: "Trimestral", fourMonth: "Cuatrimestral", semester: "Semestral", year: "Anual", custom: "Personalizada",
};
const numberFormat = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 2 });
let moneyFormat = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let monetarySymbol = "$";
export function configurePresentation(digits: number, symbol: string, locale: string) {
  moneyFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  rateFormat = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits });
  monetarySymbol = symbol;
}
let rateFormat = new Intl.NumberFormat("es-BO", { style: "percent", maximumFractionDigits: 8 });
export const money = (value: number | null | undefined) => value == null ? "—" : monetarySymbol + " " + moneyFormat.format(Object.is(value, -0) ? 0 : value);
export const format = (key: VariableKey, value: number | undefined) =>
  value === undefined ? "—" : key === "i" ? rateFormat.format(value) : key === "n" ? numberFormat.format(value) : money(value);
export const Icon = ({ name }: { name: string }) => <i className={"bi bi-" + name} aria-hidden="true" />;
export const MathText = ({ latex }: { latex: string }) => latex
  ? <Suspense fallback={<span role="status">Cargando fórmula…</span>}><MathFormula latex={latex} /></Suspense>
  : null;

export function Panel({ title, subtitle, icon, id, aside, children }: {
  title: string; subtitle: string; icon: string; id?: string; aside?: React.ReactNode; children: React.ReactNode;
}) {
  return <Card as="section" id={id} className="panel">
    <div className="chart-top">
      <div className="panel-head">
        <span className="iconbox"><Icon name={icon} /></span>
        <div><h3>{title}</h3><div className="muted">{subtitle}</div></div>
      </div>
      {aside}
    </div>
    {children}
  </Card>;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? data.warnings?.[0]?.message ?? "La API no pudo completar la solicitud.");
  return data as T;
}

export function useResource<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    void request<T>(path, { signal: controller.signal }).then(setData, () => {
      if (!controller.signal.aborted) setError("No se pudo cargar este recurso de SisEco.");
    });
    return () => controller.abort();
  }, [path, attempt]);
  return { data, error, retry: () => setAttempt(value => value + 1) };
}
