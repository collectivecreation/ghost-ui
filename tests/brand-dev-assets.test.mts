import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, stat, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildBrandDevAssets, motionAssets} from '../scripts/build-brand-dev-assets.mts';
import {JSDOM} from 'jsdom';
import {createMascotAnimation} from '../scripts/build-brand-motion.mts';

test('dev boot generates only canonical motion assets without certifying captures',async()=>{
  const root=await mkdtemp(join(tmpdir(),'ghost-brand-dev-'));
  try {
    await mkdir(join(root,'apps/web/public/brand'),{recursive:true});
    const manifest=join(root,'apps/web/public/brand/manifest.json');
    await writeFile(manifest,'retained release evidence');
    const files=await buildBrandDevAssets(root);
    assert.equal(files.length,29);
    assert.equal(new Set(files).size,29);
    assert.equal(await readFile(manifest,'utf8'),'retained release evidence');
    assert.equal(files.some(path=>/og\/|revision.json|manifest.json|\.zip$/.test(path)),false);
    for(const [path,source] of motionAssets()) assert.equal(await readFile(join(root,'apps/web/public',path),'utf8'),source);
    const target=join(root,files[0]),before=(await stat(target)).mtimeMs;
    await buildBrandDevAssets(root);
    assert.equal((await stat(target)).mtimeMs,before,'current files are not rewritten');
  } finally {await rm(root,{recursive:true,force:true});}
});

test('the installed Lottie SVG renderer feathers the night beam by four artwork units',async()=>{
  const dom=new JSDOM('<div id="player"></div>',{pretendToBeVisual:true,runScripts:'outside-only'});
  let player;
  try {
    Object.defineProperty(dom.window.HTMLCanvasElement.prototype,'getContext',{value:()=>({fillRect(){},fillStyle:''})});
    dom.window.eval(await readFile('node_modules/lottie-web/build/player/lottie_svg.js','utf8'));
    player=dom.window.lottie.loadAnimation({container:dom.window.document.querySelector('#player'),renderer:'svg',autoplay:false,loop:false,animationData:createMascotAnimation('gosh',{night:true})});
    player.goToAndStop(0,true);
    assert.equal(dom.window.document.querySelector('feGaussianBlur')?.getAttribute('stdDeviation'),'4 4');
    assert.ok(dom.window.document.querySelector('[filter^="url("]'),'filter is attached to rendered artwork');
  } finally {player?.destroy();dom.window.close();}
});
