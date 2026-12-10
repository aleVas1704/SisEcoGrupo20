import { init, use } from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { CashFlow } from "@ecoseries/contracts";
use([BarChart,GridComponent,CanvasRenderer]);
export function printChart(rows: CashFlow[]) {
  const element=document.createElement("div"); element.style.cssText="position:fixed;left:-10000px;width:900px;height:350px"; document.body.appendChild(element);
  const chart=init(element);
  try {
    chart.setOption({ animation:false,backgroundColor:"#fff",grid:{left:80,right:25,top:30,bottom:40},xAxis:{type:"category",data:rows.map(row=>row.t),axisLabel:{color:"#222"}},yAxis:{type:"value",axisLabel:{color:"#222"}},series:[{type:"bar",data:rows.map(row=>row.payment),itemStyle:{color:"#26B9C9"}}] });
    return chart.getDataURL({type:"png",pixelRatio:2});
  } finally { chart.dispose(); element.remove(); }
}
