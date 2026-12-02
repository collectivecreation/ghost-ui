import { createContext, useContext, type CSSProperties } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { thumbnailSkeletons, type SkeletonPart } from "./thumbnail-skeletons/definitions";
import "./loading-state.css";

export const PreviewComponentContext = createContext<string | null>(null);

const boundsOf = (part: SkeletonPart): readonly [number, number, number, number] =>
  "kind" in part ? [part.x, part.y, part.w, part.h] : [part[0], part[1], part[2], part[3]];

const radiusOf = (radius: number | undefined, w: number, h: number) => {
  const r = radius ?? 4;
  return r === 0 ? 0 : r >= Math.min(w, h) / 2 ? "var(--radius-pill)" : "var(--radius)";
};

export function PreviewSkeleton() {
  const slug = useContext(PreviewComponentContext);
  const definition = slug ? thumbnailSkeletons[slug] : undefined;
  if (!definition) return <div role="status" aria-label="Loading preview"><Skeleton variant="rectangle" style={{width:96, height:32}}/></div>;
  const {parts} = definition;
  const bounds = parts.map(boundsOf);
  const left = Math.min(...bounds.map(([x]) => x));
  const top = Math.min(...bounds.map(([, y]) => y));
  const width = Math.max(...bounds.map(([x,, w]) => x + w)) - left;
  const height = Math.max(...bounds.map(([,y,, h]) => y + h)) - top;
  return <div className="website-preview-loading" data-component={slug} role="status" aria-label="Loading preview">
    <div className="website-thumbnail-skeleton" style={{width, maxWidth:"100%", aspectRatio:`${width} / ${height}`}}>
      {parts.map((part, index) => {
        const [x, y, w, h] = bounds[index];
        const frame = bounds.some(([px,py,pw,ph], other) => other !== index && px >= x && py >= y && px + pw <= x + w && py + ph <= y + h && (pw < w || ph < h));
        const position: CSSProperties = {position:"absolute", left:`${(x-left)/width*100}%`, top:`${(y-top)/height*100}%`, width:`${w/width*100}%`};
        if (!("kind" in part)) {
          return <Skeleton key={index} variant="rectangle" data-frame={frame || undefined} style={{...position, height:`${h/height*100}%`, borderRadius:radiusOf(part[4], w, h)}}/>;
        }
        switch (part.kind) {
          case "outline": return <Skeleton key={index} variant="rectangle" data-frame={true} style={{...position, height:`${h/height*100}%`, borderRadius:typeof part.radius === "number" ? radiusOf(part.radius, w, h) : part.radius}}/>;
          case "grid": return <Skeleton.Grid key={index} rows={part.rows} columns={part.columns} cell={part.cell} header={part.header} frame={part.frame} style={{...position, height:`${h/height*100}%`, borderRadius:part.frame ? 0 : undefined}}/>;
          case "tip": return <Skeleton.Tip key={index} shape={part.shape} placement={part.placement} style={{...position, height:`${h/height*100}%`}}/>;
          case "bars": return <Skeleton.Bars key={index} shape={part.shape} count={part.count} heights={part.heights} style={{...position, height:`${h/height*100}%`}}/>;
          case "square": return <Skeleton key={index} variant="square" style={{...position, aspectRatio:1, borderRadius:part.radius === undefined ? undefined : radiusOf(part.radius, w, h)}}/>;
          case "line": return <Skeleton key={index} variant="rectangle" arrow={part.arrow} style={{...position, height:`${h/height*100}%`, borderRadius:0, "--ui-skeleton-arrow-size":`${Math.max(4, h * 2)}px`} as CSSProperties}/>;
        }
      })}
    </div>
  </div>;
}

export function ComponentLoadingSkeleton({slug}: {slug:string}) {
  return <PreviewComponentContext.Provider value={slug}><div className="website-component-loading-stage" aria-busy="true"><PreviewSkeleton/></div></PreviewComponentContext.Provider>;
}

export function PageSkeleton() {
  return <div className="website-page-loading website-page-loading--guide" role="status" aria-label="Loading page" aria-busy="true">
    <div className="website-page-loading-article">
      <Skeleton style={{width:"min(70%, 320px)", height:32}} />
      <Skeleton style={{width:"min(90%, 480px)"}} />
      <div className="website-page-loading-copy"><Skeleton style={{width:"65%", height:24}} />{[0,1,2,3,4].map(line => <Skeleton key={line} style={{width:line === 4 ? "60%" : "100%"}} />)}</div>
    </div>
    <aside className="website-page-loading-outline" aria-hidden="true">{[0,1,2,3,4,5].map(line => <Skeleton key={line} style={{width:line === 2 || line === 5 ? "68%" : "92%"}} />)}</aside>
  </div>;
}

export function HomeSkeleton() {
  return <div className="website-page-loading" role="status" aria-label="Loading components" aria-busy="true">
    <Skeleton style={{width:"min(80%, 320px)", height:40}} />
    <Skeleton style={{width:220}} />
    <Skeleton style={{width:"min(90%, 380px)", height:32, marginBlock:12}} />
    <div className="website-home-loading-grid">{[0,1,2,3,4,5].map(tile => <Skeleton key={tile} variant="rectangle" style={{height:312}} />)}</div>
  </div>;
}
