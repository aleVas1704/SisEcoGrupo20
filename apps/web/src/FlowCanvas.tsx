import { useEffect, useRef } from "react";
import { init, use, type EChartsType } from "echarts/core";
import { BarChart } from "echarts/charts";
import { AriaComponent, DataZoomComponent, GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { CashFlow } from "@ecoseries/contracts";
import { money } from "./shared";

use([BarChart, GridComponent, LegendComponent, TooltipComponent, DataZoomComponent, AriaComponent, CanvasRenderer]);
const axisNumber = new Intl.NumberFormat("es-BO", { maximumSignificantDigits: 6 });

export default function FlowCanvas({ rows, theme, unit, onSelect }: { rows: CashFlow[]; theme: string; unit: string; onSelect?: (t: number) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const instance = useRef<EChartsType>();
  useEffect(() => {
    if (!element.current) return;
    const chart = init(element.current);
    instance.current = chart;
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element.current);
    return () => { observer.disconnect(); chart.dispose(); instance.current = undefined; };
  }, []);
  useEffect(() => {
    const chart = instance.current;
    const click = (params: { name?: string }) => { if (params.name !== undefined) onSelect?.(Number(params.name)); };
    chart?.on("click", click);
    return () => { chart?.off("click", click); };
  }, [onSelect]);
  useEffect(() => {
    if (!instance.current) return;
    const style = getComputedStyle(document.body);
    const css = (key: string) => style.getPropertyValue(key).trim();
    const muted = css("--muted");
    const panel = css("--panel");
    const ink = css("--ink");
    const fontFamily = css("--font-strokes");
    const label = (text: string) => ({ name: text, nameTextStyle: { color: muted }, axisLabel: { color: muted } });
    instance.current.setOption({
      textStyle: { fontFamily, fontWeight: "bold", color: ink },
      animation: !matchMedia("(prefers-reduced-motion: reduce)").matches,
      aria: { enabled: true, label: { description: "Diagrama de flujo de efectivo" } },
      tooltip: { trigger: "axis", valueFormatter: (value: unknown) => typeof value === "number" ? money(value) : "—", backgroundColor: panel, textStyle: { color: ink } },
      legend: { top: 0, textStyle: { color: ink }, data: ["Ingresos", "Egresos"] },
      grid: { left: 12, right: 22, top: 36, bottom: rows.length > 15 ? 44 : 22, containLabel: true },
      xAxis: { ...label(unit || "Periodo"), nameLocation: "middle", nameGap: 25, type: "category", data: rows.map(row => String(row.t)) },
      yAxis: { ...label("Moneda"), type: "value", axisLabel: { color: muted, formatter: (value: number) => axisNumber.format(value) },
        splitLine: { lineStyle: { color: css("--line") } } },
      dataZoom: rows.length > 15 ? [{ type: "inside" }, { type: "slider", height: 13, bottom: 3 }] : [],
      series: [
        { name: "Ingresos", type: "bar", stack: "flow", data: rows.map(row => row.payment >= 0 ? row.payment : null), itemStyle: { color: css("--b"), borderRadius: [4, 4, 0, 0] } },
        { name: "Egresos", type: "bar", stack: "flow", data: rows.map(row => row.payment < 0 ? row.payment : null), itemStyle: { color: css("--accent2"), borderRadius: [0, 0, 4, 4] } },
      ],
    }, { replaceMerge: ["dataZoom"] });
  }, [rows, theme, unit]);
  return <div ref={element} role="img" aria-label="Diagrama de flujo de efectivo" className="cashflow-chart" />;
}
