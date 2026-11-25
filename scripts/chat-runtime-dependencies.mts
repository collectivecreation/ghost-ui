import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
export const runtimeDependencyRoot=resolve('tests/fixtures/chat-runtimes');
export function ensureRuntimeDependencies(){
 const manifest=JSON.parse(readFileSync(resolve(runtimeDependencyRoot,'package.json'),'utf8'));
 const valid=Object.entries(manifest.dependencies).every(([name,version])=>{const file=resolve(runtimeDependencyRoot,'node_modules',name,'package.json');return existsSync(file)&&JSON.parse(readFileSync(file,'utf8')).version===version;});
 if(!valid)execFileSync('npm',['ci','--prefix',runtimeDependencyRoot,'--ignore-scripts','--legacy-peer-deps','--omit=optional','--no-audit','--no-fund'],{stdio:'inherit'});
 return runtimeDependencyRoot;
}
