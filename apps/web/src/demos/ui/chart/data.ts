export const models = [
  { id: "gpt-5.4", model: "GPT-5.4", lab: "OpenAI", family: "GPT", version: "5.4", shortLabel: "GPT-5.4", score: 90.6, cost: 12.4, volume: 360, latency: 1.8, sampleCount: 1200 },
  { id: "claude-sonnet-4-6", model: "Claude Sonnet 4.6", lab: "Anthropic", family: "Claude Sonnet", version: "4.6", shortLabel: "Sonnet 4.6", score: 88.4, cost: 6.9, volume: 540, latency: 1.4, sampleCount: 1200 },
  { id: "gpt-5.4-mini", model: "GPT-5.4 mini", lab: "OpenAI", family: "GPT mini", version: "5.4", shortLabel: "GPT-5.4 mini", score: 87.1, cost: 3.2, volume: 1200, latency: 0.9, sampleCount: 1200 },
  { id: "claude-haiku-4-5-20251001", model: "Claude Haiku 4.5", lab: "Anthropic", family: "Claude Haiku", version: "4.5", shortLabel: "Haiku 4.5", score: 84.2, cost: 1.4, volume: 680, latency: 0.7, sampleCount: 1200 },
  { id: "gemini-3.5-flash", model: "Gemini 3.5 Flash", lab: "Google DeepMind", family: "Gemini Flash", version: "3.5", shortLabel: "Gemini 3.5 Flash", score: 81.5, cost: 2.4, volume: 420, latency: 1.1, sampleCount: 1200 },
  { id: "gemini-3.1-flash-lite", model: "Gemini 3.1 Flash-Lite", lab: "Google DeepMind", family: "Gemini Flash-Lite", version: "3.1", shortLabel: "Gemini 3.1 Flash-Lite", score: 78.9, cost: 0.6, volume: 910, latency: 0.5, sampleCount: 1200 },
];
export type ModelDatum = typeof models[number];
export const frontier = models.filter(row => !models.some(other => other.cost <= row.cost && other.score >= row.score && (other.cost < row.cost || other.score > row.score))).sort((a,b) => a.cost-b.cost);
const scores = [[61,65,64,71,69,78,76,84,87,86,89,91],[58,62,63,65,67,71,74,75,80,82,85,87],[51,56,54,62,60,65,68,71,74,76,79,82]];
export const weekly = scores.flatMap((values, series) => values.map((score,index) => ({ id: `${series}-${index+1}`, week: index+1, score, model: ["GPT-5.4","GPT-5.4 mini","Claude Haiku 4.5"][series]!, series })));
export type WeeklyDatum = typeof weekly[number];
export const primaryWeekly = weekly.filter(row => row.series === 0);
export const dailySpend = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((day,index) => ({ id:day, day, spend:[82,96,74,116,123,88,92][index]! }));
export const histogramCounts = [30,80,140,180,210,180,130,100,70,45,25,10];
export const latencies = histogramCounts.flatMap((count,bin) => Array.from({length:count},(_,index) => ({ id:`request-${bin}-${index}`, latency:(bin*200+10+180*(index+.5)/count)/1000, tokens: 100+((bin*173+index*71)%1900), model:"GPT-5.4 mini" })));
export const groupedLatencies = ["GPT-5.4 mini","Claude Sonnet 4.6","Claude Haiku 4.5"].flatMap((model,series) => latencies.filter((_,index)=>index%6===0).map((row,index) => ({...row,id:`${series}-${index}`, model, latency:row.latency*[1,1.25,.75][series]! })));
export const sampledRequests = latencies.filter((_,index)=>index%40===0);
export function retirementBalance(annualRate: number, years: number) { const rate=annualRate/12; const months=years*12; return 100000*Math.pow(1+rate,months)+800*(Math.pow(1+rate,months)-1)/rate; }
export const retirement = Array.from({length:31},(_,year)=>({id:`age-${year+35}`,age:year+35,low:retirementBalance(.04,year),balance:retirementBalance(.05,year),high:retirementBalance(.06,year)}));
export function wilson(score: number,n=1200) { const p=score/100,z=1.96,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return {low:(c-h)*100,high:(c+h)*100}; }
