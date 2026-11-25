import svgpath from 'svgpath';
import {JSDOM} from 'jsdom';
import {mascotSvg, characters, type Character, type CharacterVariant} from '../apps/web/src/brand/model.ts';

type Point = [number, number];
type PathShape = {c:boolean;v:Point[];i:Point[];o:Point[]};
type ShapeGeometry = {ty:'sh';ks:ReturnType<typeof still<PathShape>>|ReturnType<typeof keys<PathShape>>} | {ty:'el';p:ReturnType<typeof still<number[]>>;s:ReturnType<typeof still<number[]>>};
const still = <T,>(k:T) => ({a:0 as const,k});
const keys = <T,>(frames:ReadonlyArray<readonly [number,T]>) => ({a:1 as const,k:frames.map(([t,value],index) => ({t,s:Array.isArray(value)?value:[value],...(index<frames.length-1?{e:Array.isArray(frames[index+1]![1])?frames[index+1]![1]:[frames[index+1]![1]],o:{x:.3,y:0},i:{x:.3,y:1}}:{})}))});
const color = (hex:string) => hex.slice(1).match(/../g)!.map(n=>parseInt(n,16)/255);
const transform = (extra={}) => ({o:still(100),r:still(0),p:still([0,0]),a:still([0,0]),s:still([100,100]),...extra});

// Normalize the actual artwork, including arcs; never maintain a second silhouette.
export function lottiePath(d:string, matrix=''):PathShape {
  const path=svgpath(d).transform(matrix).unarc().unshort().abs();
  if('err' in path&&typeof path.err==='string'&&path.err)throw new Error(path.err);
  const v:Point[]=[],i:Point[]=[],o:Point[]=[]; let closed=false;
  const point=(x:number,y:number)=>{v.push([x,y]);i.push([0,0]);o.push([0,0]);};
  path.iterate((segment,_index,x:number,y:number)=>{
    const [cmd,...n]=segment;
    if(cmd==='M'){if(v.length)throw Error('Expected a single contour');point(n[0]!,n[1]!);}
    else if(cmd==='L')point(n[0]!,n[1]!);
    else if(cmd==='H')point(n[0]!,y);
    else if(cmd==='V')point(x,n[0]!);
    else if(cmd==='C'){o[o.length-1]=[n[0]!-x,n[1]!-y];point(n[4]!,n[5]!);i[i.length-1]=[n[2]!-n[4]!,n[3]!-n[5]!];}
    else if(cmd==='Q'){
      o[o.length-1]=[(n[0]!-x)*2/3,(n[1]!-y)*2/3];point(n[2]!,n[3]!);i[i.length-1]=[(n[0]!-n[2]!)*2/3,(n[1]!-n[3]!)*2/3];
    }else if(cmd==='Z')closed=true;
    else throw Error(`Unsupported path command ${cmd}`);
  });
  if(!v.length)throw Error('Empty artwork');
  return {c:closed,v,i,o};
}

const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const partSpec={gosh:['Hem',348],lumi:['Points',336],ember:['Flame tip',252],jack:['Lobes',432],hex:['Hat tip',408]} as const satisfies Record<Character,readonly [string,number]>;
const idleFrames={
  gosh:'0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}',
  lumi:'0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-1.6px) rotate(2deg)}',
  ember:'0%,100%{transform:translateY(0) scale(.985)}50%{transform:translateY(-2px) scale(1.025)}',
  jack:'0%,100%{transform:translateY(-.8px) rotate(-1deg)}50%{transform:translateY(0) rotate(1deg)}',
  hex:'0%,100%{transform:translateX(-1px) rotate(-1.5deg)}50%{transform:translateX(1px) rotate(1.5deg)}',
};

export function createPartFrames(character:Character) {
  if(!Object.hasOwn(partSpec,character))throw Error(`Unknown body motion ${character}`);
  const base=lottiePath(characters[character].body);
  const deform=(phase:number)=>{
    const shape=structuredClone(base);
    shape.v=shape.v.map(([x,y])=>{
      if(character==='gosh'){const w=clamp((y-80)/20);return [x+Math.sin(x*.07+phase)*.35*w,y+Math.sin(x*.07+phase)*2.2*w];}
      if(character==='lumi'){const radius=Math.hypot(x-60,y-60),w=clamp((radius-30)/20),a=Math.atan2(y-60,x-60);return [x+Math.cos(a)*Math.sin(phase+a)*1.4*w,y+Math.sin(a)*Math.sin(phase+a)*1.4*w];}
      if(character==='ember'){const w=clamp((53-y)/41);return [x+Math.sin(phase)*2.2*w,y-Math.cos(phase)*1.0*w];}
      if(character==='jack'){const w=clamp((y-73)/30);return [x+(x-60)*.012*Math.sin(phase)*w,y+Math.sin(x*.08+phase)*1.2*w];}
      const w=clamp((58-y)/48);return [x+Math.sin(phase)*2.0*w,y+Math.cos(phase)*.6*w];
    });
    return shape;
  };
  const frames=[base,deform(Math.PI/2),deform(Math.PI*1.5),base];
  for(const frame of frames){
    if(frame.c!==base.c||frame.v.length!==base.v.length||[...frame.v,...frame.i,...frame.o].flat().some(value=>!Number.isFinite(value)))throw Error(`Invalid part topology for ${character}`);
  }
  if(character==='gosh')for(let i=0;i<base.v.length;i++)if(base.v[i][1]<=80)for(const frame of frames.slice(1,3))if(frame.v[i][0]!==base.v[i][0]||frame.v[i][1]!==base.v[i][1])throw Error('Gosh head must remain fixed');
  if(frames[1].v.every((point,index)=>point[0]===base.v[index][0]&&point[1]===base.v[index][1]))throw Error(`${character} body does not change`);
  return {frames,duration:partSpec[character][1]};
}

function framePath(shape:PathShape) {
  const path=shape.v.map(([x,y],index)=>{
    if(index===0)return `M${x} ${y}`;
    const previous=index-1,[px,py]=shape.v[previous],[ox,oy]=shape.o[previous],[ix,iy]=shape.i[index];
    return `C${px+ox} ${py+oy} ${x+ix} ${y+iy} ${x} ${y}`;
  }).join('');
  return path+(shape.c?'Z':'');
}

export function generatePartMotion() {
  const styles:Partial<Record<Character,string>>={}, keyframes:string[]=[],idleKeyframes:string[]=[];
  for(const character of Object.keys(partSpec) as Character[]){
    const {frames,duration}=createPartFrames(character),name=`brand-part-body-${character}`;
    const poses=frames.map((frame,index)=>`${index*100/3}%{d:path("${framePath(frame)}")}`).join('');
    keyframes.push(`@keyframes ${name}{${poses}}`);
    idleKeyframes.push(`@keyframes brand-idle-${character}{${idleFrames[character]}}`);
    const selector=`.brand-svg-drawing[data-character="${character}"]`;
    styles[character]=`${idleKeyframes.at(-1)}${keyframes.at(-1)}${selector}{animation:brand-idle-${character} ${duration/60}s cubic-bezier(.77,0,.175,1) infinite;transform-origin:60px 60px}${selector} .brand-body{animation:${name} ${duration/60}s ease-in-out infinite}@media(prefers-reduced-motion:reduce){${selector},${selector} .brand-body{animation:none!important}}`;
  }
  const css=`@supports (d:path("M0 0")){${keyframes.join('')}${(Object.keys(partSpec) as Character[]).map(character=>`.brand-float[data-character="${character}"] .brand-svg-drawing .brand-body{animation:brand-part-body-${character} ${partSpec[character][1]/60}s ease-in-out infinite paused}.brand-float[data-character="${character}"][data-moving="true"] .brand-svg-drawing .brand-body{animation-play-state:running}`).join('')}@media(prefers-reduced-motion:reduce){.brand-mascot .brand-body{animation:none!important}}}`;
  return {css:idleKeyframes.join('')+css,json:{frames:Object.fromEntries((Object.keys(partSpec) as Character[]).map(character=>[character,createPartFrames(character).frames])),embeddedSVGstyle:styles}};
}

export function createMascotAnimation(character:Character,{theme='light',variant='filled',night=false}:{theme?:'light'|'dark';variant?:CharacterVariant;night?:boolean}={}) {
  if(!Object.hasOwn(characters,character))throw Error('Unknown character');
  const doc=new JSDOM(mascotSvg(character,{size:160,theme,variant,night}),{contentType:'image/svg+xml'}).window.document;
  const [originX,originY,width,height]=(doc.documentElement.getAttribute('viewBox')??'0 0 120 120').split(/\s+/).map(Number);
  const canvasOffset=[-originX,-originY];
  const svgStyle=doc.documentElement.getAttribute('style')??'';
  const resolveColor=(value:string)=>{
    const variable=/var\((--[\w-]+),\s*(#[\da-fA-F]{6})\)/.exec(value);
    return variable?new RegExp(`${variable[1]}:([^;]+)`).exec(svgStyle)?.[1]??variable[2]:value;
  };
  const gradients=new Map(Array.from(doc.querySelectorAll('linearGradient,radialGradient'),node=>[node.id,node]));
  const number=(value:string|null)=>value?.endsWith('%')?parseFloat(value)*1.2:parseFloat(value??'0');
  const pathBounds=(d:string)=>{
    const path=svgpath(d).abs().unarc().unshort();
    if('err' in path&&typeof path.err==='string'&&path.err)throw Error(path.err);
    let x=0,y=0;const xs:number[]=[],ys:number[]=[];
    const cubic=(p0:number,p1:number,p2:number,p3:number,t:number)=>(1-t)**3*p0+3*(1-t)**2*t*p1+3*(1-t)*t*t*p2+t**3*p3;
    const quadratic=(p0:number,p1:number,p2:number,t:number)=>(1-t)**2*p0+2*(1-t)*t*p1+t*t*p2;
    const add=(x0:number,y0:number,x1:number,y1:number)=>{xs.push(x0,x1);ys.push(y0,y1);};
    path.iterate(segment=>{
      const [cmd,...n]=segment;
      if(cmd==='M'){x=n[0]!;y=n[1]!;xs.push(x);ys.push(y);}
      else if(cmd==='L'){add(x,y,n[0]!,n[1]!);x=n[0]!;y=n[1]!;}
      else if(cmd==='H'){add(x,y,n[0]!,y);x=n[0]!;}
      else if(cmd==='V'){add(x,y,x,n[0]!);y=n[0]!;}
      else if(cmd==='C'){
        const x0=x,y0=y,x1=n[0]!,y1=n[1]!,x2=n[2]!,y2=n[3]!,x3=n[4]!,y3=n[5]!;
        add(x0,y0,x3,y3);
        for(const [p0,p1,p2,p3,values] of [[x0,x1,x2,x3,xs],[y0,y1,y2,y3,ys]] as [number,number,number,number,number[]][]){
          const a=-p0+3*p1-3*p2+p3,b=2*(p0-2*p1+p2),c=p1-p0;
          const roots=b*b-4*a*c<0?[]:Math.abs(a)<1e-9?[-c/b]:[(-b+Math.sqrt(b*b-4*a*c))/(2*a),(-b-Math.sqrt(b*b-4*a*c))/(2*a)];
          for(const t of roots)if(t>0&&t<1)values.push(cubic(p0,p1,p2,p3,t));
        }
        x=x3;y=y3;
      }else if(cmd==='Q'){
        const x0=x,y0=y,x1=n[0]!,y1=n[1]!,x2=n[2]!,y2=n[3]!;
        add(x0,y0,x2,y2);
        const tx=(x0-x1)/(x0-2*x1+x2),ty=(y0-y1)/(y0-2*y1+y2);
        if(tx>0&&tx<1)xs.push(quadratic(x0,x1,x2,tx));
        if(ty>0&&ty<1)ys.push(quadratic(y0,y1,y2,ty));
        x=x2;y=y2;
      }else if(cmd==='Z'){}else throw Error(`Unsupported gradient path command ${cmd}`);
    });
    return {x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
  };
  const gradient=(fill:string,element:Element,opacity:number)=>{
    const id=/^url\(#([^)]*)\)$/.exec(fill)?.[1],node=id&&gradients.get(id);
    if(!node)throw Error(`Missing SVG gradient ${fill}`);
    const radial=node.tagName==='radialGradient';
    const objectBounds=node.getAttribute('gradientUnits')!=='userSpaceOnUse';
    const bounds=objectBounds&&element.tagName==='path'?pathBounds(element.getAttribute('d')!):{x:0,y:0,width:120,height:120};
    const coordinate=(value:string|null,axis:'x'|'y')=>objectBounds?bounds[axis]+parseFloat(value??'0')/100*bounds[axis==='x'?'width':'height']:number(value);
    const cx=coordinate(node.getAttribute('cx')??(objectBounds?'50%':'50%'),'x'),cy=coordinate(node.getAttribute('cy')??(objectBounds?'50%':'50%'),'y');
    const r=objectBounds?number(node.getAttribute('r')??'50%')/100*Math.max(bounds.width,bounds.height):number(node.getAttribute('r')??'50%');
    const attr=(name:'x1'|'y1'|'x2'|'y2')=>coordinate(node.getAttribute(name),name[0] as 'x'|'y');
    const point=(x:number,y:number)=>({a:0,k:[x,y]});
    const stops=Array.from(node.querySelectorAll('stop')).map(stop=>{
      const style=stop.getAttribute('style')??'';
      const read=(name:string,fallback:string)=>stop.getAttribute(name)??new RegExp(`${name}:\\s*([^;]+)`).exec(style)?.[1]??fallback;
      const offset=stop.getAttribute('offset')??'0';
      return {offset:offset.endsWith('%')?parseFloat(offset)/100:parseFloat(offset),color:resolveColor(read('stop-color','black')),opacity:+read('stop-opacity','1')};
    });
    const colors=stops.flatMap(stop=>[stop.offset,...color(stop.color)]);
    const alpha=stops.flatMap(stop=>[stop.offset,stop.opacity]);
    return {ty:'gf',t:radial?2:1,s:radial?point(cx,cy):point(attr('x1'),attr('y1')),e:radial?point(cx+r,cy):point(attr('x2'),attr('y2')),h:still(0),a:still(0),r:1,o:still(opacity),g:{p:stops.length,k:still([...colors,...alpha])}};
  };
  const ink=variant==='outline'&&theme==='dark'?'#F4F4F5':'#18181B';
  const shape=(element:Element)=>{
    const tag=element.tagName;
    let geometry:ShapeGeometry;
    const transforms:string[]=[];
    for(let node:Element|null=element;node&&node.tagName!=='svg';node=node.parentElement)if(node.hasAttribute('transform'))transforms.unshift(node.getAttribute('transform')!);
    if(tag==='path')geometry={ty:'sh',ks:still(lottiePath(element.getAttribute('d')!,transforms.join(' ')))};
    else if(tag==='ellipse')geometry={ty:'el',p:still([+element.getAttribute('cx')!,+element.getAttribute('cy')!]),s:still([+element.getAttribute('rx')!*2,+element.getAttribute('ry')!*2])};
    else if(tag==='rect'){
      // The canonical flashlight is the only rounded rect; bake its parent rotation into its contour.
      const x=+element.getAttribute('x')!,y=+element.getAttribute('y')!,w=+element.getAttribute('width')!,h=+element.getAttribute('height')!,r=+element.getAttribute('rx')!;
      geometry={ty:'sh',ks:still(lottiePath(`M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`,transforms.join(' ')))};
    }else throw Error(`Unsupported artwork ${tag}`);
    if(tag==='ellipse'&&transforms.length){
      const cx=+element.getAttribute('cx')!,cy=+element.getAttribute('cy')!,rx=+element.getAttribute('rx')!,ry=+element.getAttribute('ry')!;
      geometry={ty:'sh',ks:still(lottiePath(`M${cx-rx} ${cy}a${rx} ${ry} 0 1 0 ${2*rx} 0a${rx} ${ry} 0 1 0 ${-2*rx} 0`,transforms.join(' ')))};
    }
    const inherited=(attribute:string)=>{for(let node:Element|null=element;node;node=node.parentElement)if(node.hasAttribute(attribute))return node.getAttribute(attribute);return null;};
    const fill=inherited('fill'),stroke=inherited('stroke'),opacity=+(element.getAttribute('opacity')??1)*100;
    const styles=[];
    if(fill&&fill!=='none'){
      if(fill.startsWith('url('))styles.push(gradient(fill,element,opacity));
      else styles.push({ty:'fl',c:still(color(fill==='currentColor'?inherited('color')??ink:fill)),o:opacity===16?keys([[0,16],[20,16],[48,21],[92,16],[192,16]]):still(opacity),r:1});
    }
    if(stroke&&stroke!=='none')styles.unshift({ty:'st',c:still(color(stroke==='currentColor'?inherited('color')??ink:stroke)),o:still(100),w:still(+inherited('stroke-width')! * (element.getAttribute('vector-effect') === 'non-scaling-stroke' ? 120 / 160 : 1)),lc:2,lj:2,ml:4});
    const role=element.getAttribute('data-brand-part')??tag;
    const blink=role.endsWith('eye')?{a:still([60,60]),p:still([60,60]),s:keys([[0,[100,100]],[93,[100,100]],[98,[100,12]],[103,[100,100]],[192,[100,100]]])}:{};
    // Each eye closes around its own vertical center, preserving the original face layout.
    if(role.endsWith('eye')){if(!('ks' in geometry)||geometry.ks.a!==0)throw Error('Eye requires a static canonical path');const bounds=geometry.ks.k.v;const mid=(Math.min(...bounds.map(p=>p[1]))+Math.max(...bounds.map(p=>p[1])))/2;blink.a=still([60,mid]);blink.p=still([60,mid]);}
    return {ty:'gr',nm:role,it:[geometry,...styles,{ty:'tr',...transform(blink)}]};
  };
  const {rise:y,turn:r,stretch:s}=characters[character].motion;
  const gesture={y,r,s};
  const layer=(ind:number,nm:string,shapes:ReturnType<typeof shape>[],ks:Record<string,ReturnType<typeof still>|ReturnType<typeof keys>>={},parent=1)=>({ddd:0,ind,ty:4,nm,...(parent?{parent}:{}),sr:1,ks:transform(ks),ao:0,shapes,ip:0,op:193,st:0,bm:0});
  const body=doc.querySelector(night?'.brand-night-under-body':'.brand-body')!,face=Array.from(doc.querySelectorAll('.brand-face path,.brand-face ellipse'));
  const spill=Array.from(doc.querySelectorAll('.brand-night-spill'));
  const lamp=Array.from(doc.querySelectorAll('.brand-night-only path,.brand-night-only rect,.brand-night-only ellipse'));
  const bodyShape=shape(body),partMotion=createPartFrames(character),bodyPath=bodyShape.it.find(item=>item.ty==='sh');
  if(!bodyPath||!('ks' in bodyPath))throw new Error('Canonical body path is missing.');
  bodyPath.ks=keys([[0,partMotion.frames[0]],[193/3,partMotion.frames[1]],[193*2/3,partMotion.frames[2]],[193,partMotion.frames[3]]]);
  const position=[60+canvasOffset[0],90+canvasOffset[1]];
  return {v:'5.13.0',fr:60,ip:0,op:193,w:width,h:height,nm:`${characters[character].name} · ${night?'nightlight':{gosh:'hello',lumi:'glint',ember:'lift',jack:'thank you',hex:'hat tip'}[character]}`,ddd:0,assets:[],markers:[{tm:0,cm:'greeting',dr:192}],layers:[
    {ddd:0,ind:1,ty:3,nm:'Gesture',sr:1,ks:transform({a:still([60,90]),p:keys([[0,position],[12,[position[0],position[1]+1.2]],[38,[position[0]+1,position[1]+gesture.y]],[67,[position[0]-.2,position[1]+.7]],[92,position],[192,position]]),r:keys([[0,0],[12,-gesture.r*.25],[38,gesture.r],[67,-gesture.r*.2],[92,0],[192,0]]),s:keys([[0,[100,100]],[12,[101,99]],[38,gesture.s],[67,[99.5,100.5]],[92,[100,100]],[192,[100,100]]])}),ip:0,op:193,st:0,bm:0},
    ...(lamp.length?[layer(2,'Nightlight',lamp.map(shape))]:[]),
    layer(3,'Expression',face.map(shape),{p:keys([[0,[0,0]],[18,[0,.6]],[45,[.5,-.7]],[78,[0,.2]],[100,[0,0]],[192,[0,0]]])}),
    layer(4,'Silhouette',[bodyShape]),
    // lottie-web's SVG Gaussian blur maps AE blurriness to sigma with a .3 factor.
    ...(spill.length?[{...layer(5,'Light spill',spill.map(shape)),ef:[{ty:29,nm:'Gaussian Blur',ef:[{ty:0,nm:'Blurriness',v:still(4/.3)},{ty:7,nm:'Dimensions',v:still(1)},{ty:7,nm:'Repeat Edge Pixels',v:still(0)}]}]}]:[]),
  ]};
}
