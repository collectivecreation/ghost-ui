import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

type ChartMetadataItem = { slug: string };
type ChartExample = { module: string; component: string };

// Shared by the focused Chart source exporter and the docs recipe projection.
export async function loadChartExampleCatalogue(root: string): Promise<{
  folder: string;
  metadata: ChartMetadataItem[];
  entries: Map<string, ChartExample>;
}> {
  const folder = resolve(root, 'apps/web/src/demos/ui/chart');
  const metadata: ChartMetadataItem[] = JSON.parse(await readFile(resolve(folder, 'metadata.json'), 'utf8'));
  const modules = [
    'preview',
    'lines',
    'bars',
    'relationships',
    'distributions',
    'density',
    'intervals',
    'composition',
    'views',
    'data-views',
    'native-presentation',
    'network',
    'maps',
    'polar',
    'interactions',
    'inspection',
    'guides',
    'cursors',
    'rendering',
    'exports',
  ];
  const entries = new Map<string, ChartExample>();
  for (const module of modules) {
    const source = await readFile(resolve(folder, module + '.tsx'), 'utf8');
    const registry = source.match(/export const \w+Examples[^=]*=\s*\{([\s\S]*?)\};/);
    if (registry)
      for (const match of registry[1].matchAll(
        /(?:["\']([a-z][a-z-]+)["\']|\b([a-z][a-z-]+))\s*:\s*([A-Z]\w+)/g,
      ))
        entries.set(match[1] ?? match[2], { module, component: match[3] });
  }
  entries.set('preview', { module: 'preview', component: 'ChartPreview' });
  entries.set('thumbnail', { module: 'preview', component: 'ChartThumbnail' });
  for (const item of metadata)
    if (!entries.has(item.slug)) throw Error('Missing copyable Chart recipe ' + item.slug);
  return { folder, metadata, entries };
}
