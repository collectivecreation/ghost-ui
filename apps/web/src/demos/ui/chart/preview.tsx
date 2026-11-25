import { decorative } from "@tanstack/charts/mark/decorative";
import { modelTooltipContent } from "./inspection-format";
import { tooltip } from "@tanstack/charts/tooltip";
import { defineChart, dot, lineY, text } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@/components/ui/chart";
import { frontier, models } from "./data";
import { ChartFrame, chartTheme, colors, modelColorScale } from "./shared";
import { ModelDataView } from "./data-views";
import { collisionAwareLabels } from "./point-labels";

export function ChartPreview(){return <ModelDataView slug="preview" />;}
const thumbnailRows=models.filter(row=>["gpt-5.4","gpt-5.4-mini","claude-haiku-4-5-20251001","gemini-3.1-flash-lite"].includes(row.id));
const thumbnailDefinition=defineChart({color:modelColorScale,
  marks:[decorative(lineY(frontier,{x:"cost",y:"score",stroke:colors[5],strokeWidth:1,strokeDasharray:"4 4"})),dot(models.filter(row=>row.id!=="gpt-5.4-mini"),{x:"cost",y:"score",r:4,color:"model"}),dot(models.filter(row=>row.id==="gpt-5.4-mini"),{x:"cost",y:"score",r:5,color:"model"}),decorative(collisionAwareLabels(text(thumbnailRows,{x:"cost",y:"score",text:"shortLabel",fontSize:12,fill:chartTheme.foreground,dx:row=>row.cost>10?-6:6,dy:-16,anchor:row=>row.cost>10?"end":"start"}),thumbnailRows,{x:row=>row.cost,y:row=>row.score,radius:row=>row.id==="gpt-5.4-mini"?5:4,points:models,priority:row=>row.id==="gpt-5.4-mini"?1:0}))],
  scales:{x:{scale:scaleLinear().domain([0,16]),axis:{ticks:{count:3,line:false,format:value=>`$${value}`}}},y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{ticks:{count:3,line:false}}}},theme:chartTheme,margin:{left:30,right:8,top:10,bottom:28}
}, { tooltip: { use: tooltip, content: modelTooltipContent } });
export function ChartThumbnail(){return <ChartFrame slug="thumbnail" className="chart-example-small" note={null}><Chart definition={thumbnailDefinition} height={164} ariaLabel="Model quality versus cost" tabIndex={-1}/></ChartFrame>}
