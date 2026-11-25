import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import type * as ReactTypes from 'react';
import type {Root} from 'react-dom/client';
type Example = {id:string;label:string;headingId:string;code?:string;maxWidth?:string;children?:ReactTypes.ReactNode};
type WorkspaceProps = {slug:string;title:string;toc:Array<{id:string;label:string;depth:number}>;actions:{pageUrl:string;markdown:string;markdownUrl?:string;title:string};examples:Example[];Body:ReactTypes.ComponentType;fallback?:ReactTypes.ReactNode};
type WorkspaceBundle = {ComponentWorkspace:ReactTypes.ComponentType<WorkspaceProps>;WebsiteShell:ReactTypes.ComponentType<{children?:ReactTypes.ReactNode}>};

function isWorkspaceBundle(value: unknown): value is WorkspaceBundle {
  return typeof value === 'object' && value !== null && 'ComponentWorkspace' in value &&
    typeof value.ComponentWorkspace === 'function' && 'WebsiteShell' in value && typeof value.WebsiteShell === 'function';
}

type ReactApi = typeof import('react');
type ClientApi = typeof import('react-dom/client');
type RouterApi = typeof import('@tanstack/react-router');
function isReactApi(value:unknown):value is ReactApi {return typeof value==='object'&&value!==null&&'createElement' in value&&typeof value.createElement==='function'&&'act' in value&&typeof value.act==='function'&&'useState' in value&&typeof value.useState==='function';}
function isClientApi(value:unknown):value is ClientApi {return typeof value==='object'&&value!==null&&'createRoot' in value&&typeof value.createRoot==='function';}
function isRouterApi(value:unknown):value is RouterApi {return typeof value==='object'&&value!==null&&'createRouter' in value&&typeof value.createRouter==='function'&&'createRootRoute' in value&&typeof value.createRootRoute==='function'&&'createRoute' in value&&typeof value.createRoute==='function'&&'createMemoryHistory' in value&&typeof value.createMemoryHistory==='function'&&'RouterContextProvider' in value&&typeof value.RouterContextProvider==='function';}

function mustQuery(parent: ParentNode, selector: string): HTMLElement {
  const element = parent.querySelector(selector);
  assert.ok(element instanceof HTMLElement, `Expected ${selector} to match an HTML element`);
  return element;
}

function mustQueryAll(parent: ParentNode, selector: string): HTMLElement[] {
  const elements: HTMLElement[] = [];
  for (const element of parent.querySelectorAll(selector)) {
    assert.ok(element instanceof HTMLElement, `Expected ${selector} to match HTML elements`);
    elements.push(element);
  }
  return elements;
}

test('Table/Grid reader navigation does not rerender every MDX specimen or lose local state', async () => {
  const priorEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'test';
  const directory = mkdtempSync(join(process.cwd(), '.table-grid-reading-'));
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {url:'http://localhost/components/table', pretendToBeVisual:true});
  const keys = ['window','document','navigator','HTMLElement','Element','Node','NodeFilter','DocumentFragment','Event','MouseEvent','KeyboardEvent','MutationObserver','getComputedStyle','matchMedia','requestAnimationFrame','cancelAnimationFrame','ResizeObserver','IS_REACT_ACT_ENVIRONMENT','self','SVGElement','IntersectionObserver'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const key of keys.slice(0,13)) Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:dom.window[key]});
  dom.window.matchMedia = () => ({media:'',matches:false,onchange:null,dispatchEvent:()=>true,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  let readingLabelObservations=0;
  Object.assign(globalThis,{matchMedia:dom.window.matchMedia,IS_REACT_ACT_ENVIRONMENT:true});
  Object.defineProperty(globalThis,'self',{configurable:true,writable:true,value:dom.window});
  Object.defineProperty(globalThis,'SVGElement',{configurable:true,writable:true,value:dom.window.SVGElement});
  Object.defineProperty(globalThis,'requestAnimationFrame',{configurable:true,writable:true,value:(callback:FrameRequestCallback)=>dom.window.requestAnimationFrame(()=>callback(performance.now()))});
  Object.defineProperty(globalThis,'cancelAnimationFrame',{configurable:true,writable:true,value:dom.window.cancelAnimationFrame.bind(dom.window)});
  Object.defineProperty(globalThis,'ResizeObserver',{configurable:true,writable:true,value:class{observe(node:Element){if(node.classList.contains('ui-tree-view__label')&&node.closest('.workspace-page-outline'))readingLabelObservations++;}unobserve(){}disconnect(){}}});
  dom.window.scrollTo = () => {};
  Object.defineProperty(globalThis,'IntersectionObserver',{configurable:true,writable:true,value:class{#callback:IntersectionObserverCallback;#targets=new Set<Element>();constructor(callback:IntersectionObserverCallback){this.#callback=callback;}observe(target:Element){this.#targets.add(target);setTimeout(()=>{if(this.#targets.has(target))this.#callback([{target,isIntersecting:true,intersectionRatio:1} as IntersectionObserverEntry],this as unknown as IntersectionObserver);},0);}unobserve(target:Element){this.#targets.delete(target);}disconnect(){this.#targets.clear();}}});
  dom.window.HTMLElement.prototype.getAnimations = () => [];
  dom.window.HTMLElement.prototype.getBoundingClientRect = function(){const top=({overview:32,examples:900,'example-one':1000,'example-two':1800})[this.id]??0;return {top,left:0,right:800,bottom:top+40,width:800,height:40,x:0,y:top,toJSON(){}};};
  Object.defineProperty(dom.window.HTMLElement.prototype,'clientHeight',{get(){return 780;}});
  Object.defineProperty(dom.window.HTMLElement.prototype,'scrollHeight',{get(){return 3000;}});
  dom.window.HTMLElement.prototype.scrollTo = function(arg?:number|ScrollToOptions){this.scrollTop=typeof arg==='number'?arg:arg?.top??0;this.dispatchEvent(new dom.window.Event('scroll'));};
  let root:Root|undefined;
  let reactAct:ReactApi['act']|undefined;
  try {
    const require=createRequire(import.meta.url);
    const reactCandidate:unknown=require('react'),clientCandidate:unknown=require('react-dom/client'),routerCandidate:unknown=require('@tanstack/react-router');
    assert.ok(isReactApi(reactCandidate)&&isClientApi(clientCandidate)&&isRouterApi(routerCandidate),'the harness dependencies expose their required APIs');
    const React=reactCandidate;
    reactAct=React.act;
    const {createRoot}=clientCandidate;
    const {createRouter,createRootRoute,createRoute,createMemoryHistory,RouterContextProvider}=routerCandidate;
    const outfile=join(directory,'workspace.cjs');
    await build({stdin:{contents:'export {ComponentWorkspace} from "./apps/web/src/website/ComponentWorkspace";export {WebsiteShell} from "./apps/web/src/website/WebsiteShell";',resolveDir:process.cwd(),loader:'tsx'},outfile,bundle:true,platform:'node',format:'cjs',jsx:'automatic',external:['react','react-dom','react-dom/*','@base-ui/*','@tanstack/*','lucide-react','clsx','tailwind-merge'],alias:{'@':join(process.cwd(),'src')},loader:{'.css':'empty'},logLevel:'silent',plugins:[{name:'mdx-fixture',setup(builder){builder.onLoad({filter:/apps\/web\/src\/components\/mdx\.tsx$/},()=>({contents:'export const mdxComponents = {};',loader:'js'}));}}]});
    const candidate:unknown=createRequire(import.meta.url)(outfile);
    assert.ok(isWorkspaceBundle(candidate),'the bundle exports the existing workspace owners');
    const {ComponentWorkspace,WebsiteShell}=candidate;
    for (const slug of ['table','data-grid']) {
      window.history.replaceState(null,'',`/components/${slug}`);
      const route=createRootRoute();
      const router=createRouter({routeTree:route.addChildren([createRoute({getParentRoute:()=>route,path:'/components/$slug'})]),history:createMemoryHistory({initialEntries:[`/components/${slug}`]})});
      await router.load();
      let activeEffects=0,stageMounts=0;
      function StatefulExample(){const [checked,setChecked]=React.useState(false);React.useEffect(()=>{activeEffects++;stageMounts++;return()=>{activeEffects--;};},[]);return React.createElement('button',{'data-stage-state':'','aria-pressed':checked,onClick:()=>setChecked(value=>!value)},'Stage state');}
      const examples=['one','two'].map(id=>({id:`example-${id}`,label:id,headingId:'examples',code:id,maxWidth:id==='one'?'wide':'default',children:React.createElement(StatefulExample)}));
      let renders=0;
      function Body(){renders++;const [checked,setChecked]=React.useState(false);return React.createElement(React.Fragment,null,React.createElement('button',{'data-reader-state':'', 'aria-pressed':checked,onClick:()=>setChecked(value=>!value)},'Local state'),React.createElement('h2',{id:'examples'},'Examples'),...examples.map(example=>React.createElement('section',{id:example.id,key:example.id},example.label)));}
      const appRoot=createRoot(mustQuery(document,'#app'));root=appRoot;
      await React.act(async()=>appRoot.render(React.createElement(RouterContextProvider,{router,children:null},React.createElement(WebsiteShell,null,React.createElement(ComponentWorkspace,{slug,title:slug,toc:[{id:'examples',label:'Examples',depth:2}],actions:{pageUrl:`/components/${slug}`,markdown:'# Test',markdownUrl:`/components/${slug}.md`,title:slug},examples,Body})))));
      await React.act(async()=>{await new Promise(resolve=>setTimeout(resolve,50));});
      const docs=[...mustQueryAll(document, '.workspace-utilities button')].find(button=>button.textContent==='Docs');
      assert.ok(docs);
      assert.equal(window.location.pathname,`/components/${slug}`);
      assert.equal(window.location.hash,'','each case starts without the prior case fragment');
      assert.equal(router.latestLocation.hash,'','the memory router starts without a stale fragment');
      assert.equal(mustQuery(document, '.website-workspace').dataset.layout,'preview','each case starts in its own preview');
      assert.equal(mustQuery(document, '.workspace-live-demo').style.width,'fit-content','table and grid previews size to their contents');
      assert.equal(mustQuery(document, '.workspace-live-demo').style.maxWidth,'100%','wide tables and grids are capped by the available pane');
      await React.act(async()=>mustQuery(document, '[data-stage-state]').click());
      await React.act(async()=>docs.click());
      assert.equal(activeEffects,1);
      await React.act(async()=>mustQuery(document, 'button[aria-label="Maximize docs"]').click());
      assert.equal(mustQuery(document, '.website-workspace').dataset.layout,'docs');
      assert.equal(activeEffects,1,'maximizing Docs must not cancel caller-owned showcase work');
      const minimizeDocs=mustQuery(document, 'button[aria-label="Minimize docs"]');
      assert.ok(minimizeDocs,'maximized Docs provides a control to return to split view');
      await React.act(async()=>minimizeDocs.click());
      assert.equal(mustQuery(document, '.website-workspace').dataset.layout,'split');
      assert.equal(activeEffects,1);
      assert.equal(mustQuery(document, '[data-stage-state]').getAttribute('aria-pressed'),'true','showcase state survives maximizing Docs');
      await React.act(async()=>mustQuery(document, '[data-reader-state]').click());
      const before=renders;
      await React.act(async()=>{window.location.hash='#example-two';window.dispatchEvent(new dom.window.Event('hashchange'));});
      assert.equal(mustQuery(document, '.website-workspace').dataset.activeExample,'example-two');
      assert.equal(renders,before,'changing the active reading/example section must not rerender MDX');
      assert.equal(mustQuery(document, '[data-reader-state]').getAttribute('aria-pressed'),'true');
      await React.act(async()=>{await new Promise(resolve=>setTimeout(resolve,350));});
      assert.equal(mustQuery(document, '.workspace-live-demo').style.maxWidth,'440px','compact examples retain their authored presentation width');
      await React.act(async()=>mustQuery(document, 'button[aria-label="Maximize docs"]').click());
      await React.act(async()=>{await new Promise(resolve=>setTimeout(resolve,50));});
      const beforeLabels=readingLabelObservations,beforeMounts=stageMounts;
      await React.act(async()=>{window.location.hash='#example-one';window.dispatchEvent(new dom.window.Event('hashchange'));});
      await React.act(async()=>{await new Promise(resolve=>setTimeout(resolve,50));});
      assert.equal(mustQuery(document, '.website-workspace').dataset.activeExample,'example-one');
      assert.ok(readingLabelObservations-beforeLabels<=2,`changing the active heading reconnected ${readingLabelObservations-beforeLabels} outline labels; only the old and new active labels can change`);
      assert.equal(stageMounts,beforeMounts,'reading another section must not build a hidden showcase');
      await React.act(async()=>appRoot.unmount());root=undefined;
    }
  } finally {
    const currentRoot=root;
    if(currentRoot){assert.ok(reactAct,'React was validated before the root was created');await reactAct(async()=>currentRoot.unmount());}
    dom.window.close();
    for(const [key,value]of previous)if(value)Object.defineProperty(globalThis,key,value);else Reflect.deleteProperty(globalThis,key);
    if(priorEnv===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=priorEnv;
    rmSync(directory,{recursive:true,force:true});
  }
});
