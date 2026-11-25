import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {mascotSvg, characters, characterNames, type CharacterVariant} from '../apps/web/src/brand/model.ts';
import {createMascotAnimation, generatePartMotion} from './build-brand-motion.mts';

// Dev startup must not require browser captures that need the dev server to run.
// Full brand:assets still validates and builds the complete release/download pack.
export function* motionAssets() {
  for (const character of characterNames) {
    yield [`brand/downloads/${character}-animated.svg`, mascotSvg(character, {size:240, theme:'light', variant:'filled', animated:true, label:characters[character].name})];
    for (const theme of ['light','dark'] as const) for (const variant of ['outline','filled'] as CharacterVariant[]) {
      yield [`brand/downloads/${character}-${variant}${theme==='dark'?'-dark':''}-motion.json`, JSON.stringify(createMascotAnimation(character, {theme, variant}))];
    }
  }
  yield ['brand/downloads/gosh-night-motion.json', JSON.stringify(createMascotAnimation('gosh', {theme:'dark', variant:'filled', night:true}))];
  yield ['brand/downloads/gosh-flashlight.svg', mascotSvg('gosh', {size:240, theme:'dark', variant:'filled', night:true, label:'Gosh holding a flashlight'})];
}

export async function buildBrandDevAssets(root=resolve(fileURLToPath(new URL('../', import.meta.url)))) {
  const generated=generatePartMotion();
  const files=[...motionAssets()].map(([path,source])=>[`apps/web/public/${path}`,source]);
  files.push(['apps/web/src/brand/mascot-part-motion.css',generated.css+'\n'], ['apps/web/src/brand/part-motion.generated.json',JSON.stringify(generated.json)+'\n']);
  for (const [path,source] of files) {
    const target=resolve(root,path);
    if (await readFile(target,'utf8').catch(()=>null)===source) continue;
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target+'.tmp',source);
    await rename(target+'.tmp',target);
  }
  console.log(`Development brand assets current: ${files.length} source-owned files. Social capture and release manifests unchanged.`);
  return files.map(([path])=>path);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) await buildBrandDevAssets();
