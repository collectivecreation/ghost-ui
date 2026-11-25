import {createFileRoute} from '@tanstack/react-router';
import {useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties} from 'react';
import {COMPONENT_SECTIONS} from '../inventory';
import {demos} from '../demos/registry';
import {PreviewComponentContext} from '../website/LoadingState';
import {socialLayout} from '../brand/social-layout';
import '../brand/brand.css';

const slugs=COMPONENT_SECTIONS.flatMap(section=>section.entries.map(entry=>entry.slug));
const batchSize=8;
const {primaryWidth, primaryHeight, primaryRadius, thumbnailWidth, thumbnailHeight}=socialLayout;

function validateSearch(search:Record<string,unknown>) {
  const batch=Number(search.batch??0),theme=search.theme??'light',capture=search.capture,layout=search.layout??'default';
  if(!Number.isInteger(batch)||batch<0||batch>=Math.ceil(slugs.length/batchSize))throw new Error('Invalid thumbnail batch.');
  if(theme!=='light'&&theme!=='dark')throw new Error('Invalid thumbnail theme.');
  if(layout!=='default'&&layout!=='social')throw new Error('Invalid thumbnail layout.');
  if(capture!==undefined&&(typeof capture!=='string'||!(layout==='social'?slugs:slugs.slice(batch*batchSize,(batch+1)*batchSize)).includes(capture)))throw new Error('Capture slug is outside this thumbnail batch.');
  return {batch,theme,capture,layout} as const;
}

export const Route=createFileRoute('/design/brand-thumbnails')({
  validateSearch,
  head:()=>({meta:[{name:'robots',content:'noindex, nofollow'}]}),
  component:BrandThumbnailBatch,
});

function BrandThumbnailBatch() {
  const {batch,theme,capture,layout}=Route.useSearch();
  const batchSlugs=useMemo(()=>slugs.slice(batch*batchSize,(batch+1)*batchSize),[batch]);
  const shown=capture?[capture]:batchSlugs;
  const root=useRef<HTMLElement>(null);
  const [ready,setReady]=useState(false);
  const [missing,setMissing]=useState<string[]>([]);

  useEffect(()=>{
    setReady(false);
    setMissing([]);
    const previousTheme=document.documentElement.dataset.theme,previousEmbed=document.body.dataset.embed;
    document.documentElement.dataset.theme=theme;
    document.body.dataset.embed='true';
    let alive=true;
    const check=async()=>{
      await document.fonts.ready;
      const deadline=Date.now()+15000;
      while(alive&&Date.now()<deadline){
        const cells=Array.from(root.current?.querySelectorAll<HTMLElement>('[data-capture-cell]')??[]);
        const failed=cells.filter(cell=>cell.dataset.captureMissing==='true').map(cell=>cell.dataset.component??'unknown');
        const loaded=cells.length===shown.length&&cells.every(cell=>{const content=cell.querySelector<HTMLElement>('.brand-thumbnail-content');return !cell.querySelector('.website-preview-loading,.website-component-loading-stage')&&Boolean(content?.childNodes.length&&content.offsetWidth&&content.offsetHeight&&(layout!=='social'||content.dataset.fitScale))&&Array.from(cell.querySelectorAll('img')).every(image=>image.complete&&image.naturalWidth>0);});
        if(failed.length){setMissing(failed);return;}
        if(loaded){
          const bounds=()=>cells.map(cell=>{const content=cell.querySelector<HTMLElement>('.brand-thumbnail-content')!.getBoundingClientRect();return [content.x,content.y,content.width,content.height];});
          const before=bounds();await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
          const after=bounds(),stable=before.every((rect,index)=>rect.every((value,axis)=>Math.abs(value-after[index][axis])<.5));
          const fitted=layout!=='social'||cells.every(cell=>{const content=cell.querySelector<HTMLElement>('.brand-thumbnail-content')!.getBoundingClientRect(),fit=cell.querySelector<HTMLElement>('.brand-thumbnail-fit')!.getBoundingClientRect();return content.width<=fit.width+1&&content.height<=fit.height+1;});
          if(stable&&fitted){if(alive)setReady(true);return;}
        }
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      if(alive)setMissing(shown.filter(slug=>!root.current?.querySelector(`[data-capture-cell][data-component="${CSS.escape(slug)}"]`)||root.current?.querySelector(`[data-capture-cell][data-component="${CSS.escape(slug)}"] .website-preview-loading`)));
    };
    void check();
    return()=>{alive=false;if(previousTheme===undefined)delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=previousTheme;if(previousEmbed===undefined)delete document.body.dataset.embed;else document.body.dataset.embed=previousEmbed;};
  },[theme,shown.join(','),layout]);

  const social=layout==='social';
  return <main ref={root} className="brand-thumbnail-capture" data-capture-layout={layout} data-capture-batch={batch} data-theme={theme} data-capture-ready={ready||undefined} data-capture-missing={missing.join(',')||undefined} style={social?{display:'grid',gridTemplateColumns:`${primaryWidth}px`,width:primaryWidth,minWidth:primaryWidth,height:primaryHeight,minHeight:primaryHeight,justifyContent:'start',alignContent:'start'}:undefined}>
    {shown.map(slug=>{
      const Specimen=demos[slug]?.Thumbnail??demos[slug]?.Component;
      return <section key={slug} className="brand-thumbnail-cell" data-capture-cell data-component={slug} data-capture-missing={!Specimen||undefined} style={social?{display:'grid',width:primaryWidth,height:primaryHeight,boxSizing:'border-box',placeItems:'center',overflow:'hidden',borderRadius:primaryRadius,background:'var(--card)'}:undefined}>
        {Specimen?<PreviewComponentContext.Provider value={slug}><MeasuredSpecimen slug={slug} Specimen={Specimen} layout={layout}/></PreviewComponentContext.Provider>:<p role="alert">Missing canonical demo for {slug}</p>}
      </section>;
    })}
  </main>;
}

function MeasuredSpecimen({slug,Specimen,layout}:{slug:string;Specimen:ComponentType;layout:'default'|'social'}) {
  const content=useRef<HTMLDivElement>(null);
  const [scale,setScale]=useState(1);
  useEffect(()=>{
    const node=content.current;if(!node)return;
    const measure=()=>{
      const children=Array.from(node.children,child=>child as HTMLElement);
      if(layout==='social'){
        // Match the gallery's thumbnail canvas; never enlarge each control to fill the frame.
        const next=Math.min(primaryWidth/thumbnailWidth,primaryHeight/thumbnailHeight);node.dataset.fitScale=String(next);setScale(next);
      } else {
        const width=Math.max(node.offsetWidth,...children.map(child=>child.offsetWidth)),height=node.offsetHeight;
        if(width&&height)setScale(Math.min(1,436/width,566/height));
      }
    };
    const observer=new ResizeObserver(measure);observer.observe(node);measure();return()=>observer.disconnect();
  },[slug,layout]);
  return <div className="brand-thumbnail-fit" style={layout==='social'?{width:primaryWidth,height:primaryHeight,maxWidth:primaryWidth,maxHeight:primaryHeight}:undefined}><div ref={content} className="brand-thumbnail-content" style={{'--brand-thumbnail-scale':scale,...(layout==='social'?{width:thumbnailWidth,height:thumbnailHeight,maxWidth:thumbnailWidth,padding:16,boxSizing:'border-box',justifyContent:'center'}: {})} as CSSProperties}><Specimen/></div></div>;
}
