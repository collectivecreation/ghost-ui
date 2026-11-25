#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
type Component = { name: string; source: string; package?: { exportName?: string } };
type RegistryItem = { name: string; files: { path: string }[] };
const root = path.join(import.meta.dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/components/ui/component-manifest.json'), 'utf8')) as { components: Component[] };
const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8')) as { items: RegistryItem[] };
const [command = 'help', ...args] = process.argv.slice(2);
const normalize = (value: unknown): string => String(value).toLowerCase().replace(/[\s_-]/g, '');
const findComponent = (name: string): Component | undefined => manifest.components.find(item => [item.name, item.package?.exportName].some(value => value && normalize(value) === normalize(name)));
function itemOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const url = new URL(value);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw Error('Registry origin must be HTTPS, or HTTP localhost, without a path or credentials.');
  return url.origin;
}
try {
  switch (command) {
    case 'ls':
      manifest.components.forEach((item: Component) => console.log(`${item.package?.exportName ?? item.name}\t${item.name}\t${item.source}`));
      break;
    case 'doc': {
      const component = findComponent(args.join(' '));
      if (!component) throw Error(`Unknown component: ${args.join(' ')}`);
      console.log(JSON.stringify(component, null, 2));
      break;
    }
    case 'docs': {
      const { DOCS } = require(path.join(root, 'apps/web/src/inventory.ts')) as { DOCS: { label: string; slug: string }[] };
      DOCS.forEach((entry: { label: string; slug: string }) => console.log(`${entry.label}\t/docs/${entry.slug}`));
      break;
    }
    case 'blocks':
      console.log('No installable Ghost UI blocks are registered.');
      break;
    case 'add': {
      const flag = args.indexOf('--origin');
      if (flag >= 0 && (flag !== args.length - 2 || !args[flag + 1])) throw Error('Use add <name> --origin <registry-origin>.');
      const names = flag >= 0 ? args.slice(0, flag) : args;
      if (names.some(value => value.startsWith('--'))) throw Error('Unknown add option.');
      const name = names.join(' ');
      const component = findComponent(name);
      const item = registry.items.find((item: RegistryItem) => item.name === (component?.name ?? name));
      if (!item) throw Error(`No registry source for: ${name}`);
      const origin = itemOrigin(flag >= 0 ? args[flag + 1] : process.env.GHOST_REGISTRY_ORIGIN);
      console.log(`Ghost UI source: ${item.files.map((file: { path: string }) => file.path).join(', ')}`);
      if (origin) console.log(`Install URL: ${origin}/r/${item.name}.json`);
      else console.log('Pass --origin <registry-origin> to print an install URL.');
      break;
    }
    case 'help':
      console.log('Ghost UI CLI\n\nls                         List current components\ndoc <name>                 Inspect a current component contract\ndocs                       Print the documentation sitemap\nblocks                     List registered product blocks\nadd <name> [--origin URL]   Resolve registry source (does not install)');
      break;
    default: throw Error(`Unknown command: ${command}`);
  }
} catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
