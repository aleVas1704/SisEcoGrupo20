import { useEffect, useRef } from "react";
import { init, use } from "echarts/core";
import { LineChart } from "echarts/charts";
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
use([LineChart, AriaComponent, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);
export default function AnalysisChart({ x, series }: { x: string[]; series: { name: string; values: (number | null)[] }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = init(ref.current);
    const style = getComputedStyle(document.body);
    const color = style.getPropertyValue("--ink").trim();
    chart.setOption({ animation: false, color: [style.getPropertyValue("--b").trim(), style.getPropertyValue("--accent2").trim()], aria: { enabled: true, label: { description: "Comparación de escenarios" } }, tooltip: { trigger: "axis" }, legend: { textStyle: { color } }, grid: { containLabel: true, left: 15, right: 15, bottom: 30 }, xAxis: { type: "category", data: x, axisLabel: { color } }, yAxis: { type: "value", axisLabel: { color } }, series: series.map(item => ({ name: item.name, type: "line", data: item.values, connectNulls: false })) });
    const resize = new ResizeObserver(() => chart.resize()); resize.observe(ref.current);
    return () => { resize.disconnect(); chart.dispose(); };
  }, [x, series]);
  return <div ref={ref} style={{ height: 320 }} role="img" aria-label="Comparación de escenarios" />;
}
