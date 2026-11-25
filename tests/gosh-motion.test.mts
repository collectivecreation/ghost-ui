import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createMascotAnimation,lottiePath} from '../scripts/build-brand-motion.mts';
import {characterNames,characters,mascotSvg,type Character} from '../apps/web/src/brand/model.ts';
import {JSDOM} from 'jsdom';
import {unzipSync} from 'fflate';

test('SVG conversion preserves relative curves, quadratics, arcs and closed contours',()=>{
  const p=lottiePath('M10 10q3 6 6 0v10h-6z');
  assert.deepEqual(p.v,[[10,10],[16,10],[16,20],[10,20]]);
  assert.deepEqual(p.o[0],[2,4]);assert.deepEqual(p.i[1],[-2,4]);assert.equal(p.c,true);
  const arc=lottiePath('M25 50a35 35 0 0 1 70 0');
  assert.ok(Math.abs(arc.v.at(-1)![0]-95)<1e-10&&Math.abs(arc.v.at(-1)![1]-50)<1e-10);assert.ok(arc.v.length>=3);assert.ok(arc.o.some(v=>v.some(Boolean)));
  assert.throws(()=>lottiePath('M0 0M1 1'),/single contour/);
  assert.throws(()=>lottiePath('garbage'));
});
test('every portable gesture retains canonical paths, finite playback, smooth endpoints and no external assets',()=>{
  const signatures=new Set();
  for(const character of characterNames)for(const theme of ['light','dark'] as const)for(const variant of ['outline','filled'] as const){
    const a=createMascotAnimation(character,{theme,variant});
    assert.equal(a.fr,60);assert.ok(a.op/a.fr<4);assert.deepEqual(a.assets,[]);
    const silhouette=a.layers.find(l=>l.nm==='Silhouette');if(!silhouette||!('shapes' in silhouette))throw new Error('Silhouette layer is missing its shapes.');
    const body=silhouette.shapes[0]!;
    const bodyGeometry=body.it[0];if(!bodyGeometry||!('ks' in bodyGeometry))throw new Error('Silhouette path is missing.');
    assert.equal(bodyGeometry.ks.a,1,'body motion retains animated canonical geometry');
    if(bodyGeometry.ks.a!==1)throw new Error('Body motion keyframes are missing.');
    const bodyFrames=bodyGeometry.ks.k;
    const canonical=lottiePath(characters[character].body);
    assert.equal(bodyFrames.length,4);
    assert.deepEqual(bodyFrames[0]!.s,[canonical]);
    assert.deepEqual(bodyFrames.at(-1)!.s,[canonical],'body returns to its canonical contour');
    for(const frame of bodyFrames){
      const shape=frame.s[0];assert.ok(shape);
      assert.equal(shape.c,canonical.c);
      for(const part of ['v','i','o'] as const){
        assert.equal(shape[part].length,canonical[part].length,'morph topology is stable');
        assert.ok(shape[part].flat().every(Number.isFinite));
      }
    }
    assert.notDeepEqual(bodyFrames[1]!.s,bodyFrames[0]!.s,'the body actually moves');
    assert.equal(body.it.some((item:unknown)=>typeof item==='object'&&item!==null&&'ty' in item&&item.ty==='gf'),variant==='filled');
    if(variant==='filled')assert.equal(body.it.some((item:unknown)=>typeof item==='object'&&item!==null&&'ty' in item&&item.ty==='st'),false,'pastel bodies have no outline');
    else assert.ok(body.it.some((item:unknown)=>typeof item==='object'&&item!==null&&'ty' in item&&item.ty==='st'),'outline artwork retains its stroke');
    const rig=a.layers[0]!;
    for(const prop of ['p','r','s'] as const){
      const values=rig.ks[prop].k;if(!Array.isArray(values))throw new Error(`Missing animated ${prop} frames.`);const frames:unknown[]=values;
      const start=frames[0],end=frames.at(-1),settled=frames.at(-2);
      if(!start||typeof start!=='object'||!('s' in start)||!end||typeof end!=='object'||!('s' in end)||!settled||typeof settled!=='object'||!('s' in settled))throw new Error(`Incomplete animated ${prop} frames.`);
      assert.deepEqual(start.s,end.s);
      assert.deepEqual(settled.s,end.s,'settles before end, including zero endpoint velocity');
    }
    assert.equal(/"(?:ef|refId|x)":/.test(JSON.stringify(a.layers).replaceAll('"x":0.3','')),false,'no expressions, raster refs or effects');
    if(theme==='light'&&variant==='filled')signatures.add(JSON.stringify(rig.ks));
  }
  assert.equal(signatures.size,5);
  assert.throws(()=>createMascotAnimation('missing' as Character),/Unknown character/);
});
test('nightlight includes portable gradient and canonical flashlight geometry',()=>{
  const a=createMascotAnimation('gosh',{theme:'dark',night:true});
  assert.ok(a.layers.some(l=>l.nm==='Nightlight'));
  const silhouette=a.layers.find(l=>l.nm==='Silhouette');if(!silhouette||!('shapes' in silhouette))throw new Error('Silhouette layer is missing its shapes.');
  assert.ok(silhouette.shapes[0]!.it.some((item:unknown)=>typeof item==='object'&&item!==null&&'ty' in item&&item.ty==='gf'));
  const face=a.layers.find(l=>l.nm==='Expression');if(!face||!('shapes' in face))throw new Error('Expression layer is missing its shapes.');
  const stroke=face.shapes[0]!.it.find((item:unknown)=>typeof item==='object'&&item!==null&&'ty' in item&&item.ty==='st');
  if(!stroke||!('c' in stroke)||typeof stroke.c!=='object'||stroke.c===null||!('k' in stroke.c))throw new Error('Nightlight face stroke is missing.');
  const dom=new JSDOM(mascotSvg('gosh',{theme:'dark',night:true}),{contentType:'image/svg+xml'});
  try{
    const faceColor=dom.window.document.querySelector('.brand-face')?.getAttribute('color');
    assert.match(faceColor??'',/^#[\da-f]{6}$/i);
    assert.deepEqual(stroke.c.k,faceColor!.slice(1).match(/../g)!.map(channel=>parseInt(channel,16)/255),'nightlight keeps canonical face ink');
  }finally{dom.window.close();}
});
test('generated Lottie downloads and complete ZIP use the same authored animations',async()=>{
  const manifest=JSON.parse(await readFile('apps/web/public/brand/manifest.json','utf8')) as {files:{path:string}[]};
  const motion=manifest.files.filter(f=>f.path.endsWith('-motion.json'));
  assert.equal(motion.length,21);
  const pack=unzipSync(await readFile('apps/web/public/brand/ghost-ui-brand.zip'));
  for(const file of motion){
    const bytes=await readFile(`apps/web/public/${file.path}`);
    assert.deepEqual(bytes,Buffer.from(pack[file.path.replace(/^brand\//,'')]));
    assert.equal(JSON.parse(bytes.toString('utf8')).fr,60);
  }
});
