import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';

type Inventory = typeof import('../apps/web/src/inventory.ts');

export async function loadInventory(root = process.cwd()): Promise<Inventory> {
  const source=await fs.readFile(path.join(root,'apps/web/src/inventory.ts'),'utf8');
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
}
