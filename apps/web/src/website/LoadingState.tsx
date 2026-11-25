import { createContext, useContext } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { thumbnailSkeletons } from "./thumbnail-skeletons/definitions";
import "./loading-state.css";

export const PreviewComponentContext = createContext<string | null>(null);

export function PreviewSkeleton() {
  const slug = useContext(PreviewComponentContext);
  const definition = slug ? thumbnailSkeletons[slug] : undefined;
  if (!definition) return <div role="status" aria-label="Loading preview"><Skeleton variant="rectangle" style={{width:96, height:32}}/></div>;
  const {parts} = definition;
  const left = Math.min(...parts.map(part => part[0]));
  const top = Math.min(...parts.map(part => part[1]));
  const width = Math.max(...parts.map(part => part[0] + part[2])) - left;
  const height = Math.max(...parts.map(part => part[1] + part[3])) - top;
  return <div className="website-preview-loading" data-component={slug} role="status" aria-label="Loading preview">
    <div className="website-thumbnail-skeleton" style={{width, maxWidth:"100%", aspectRatio:`${width} / ${height}`}}>
      {parts.map(([x,y,w,h,r = 4], index) => {
        const frame = parts.some(([px,py,pw,ph], other) => other !== index && px >= x && py >= y && px + pw <= x + w && py + ph <= y + h && (pw < w || ph < h));
        return <Skeleton key={index} variant="rectangle" data-frame={frame || undefined} style={{position:"absolute", left:`${(x-left)/width*100}%`, top:`${(y-top)/height*100}%`, width:`${w/width*100}%`, height:`${h/height*100}%`, borderRadius:r === 0 ? 0 : r >= Math.min(w,h)/2 ? "var(--radius-pill)" : "var(--radius)"}}/>;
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
