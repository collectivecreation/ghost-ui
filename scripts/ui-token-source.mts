import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const CANONICAL_RELATIVE_PATH = 'design-system/tokens.css';
export const COMPAT_RELATIVE_PATH = 'src/components/ui/tokens.css';

export function sourcePaths(repoRoot?: string) {
  const root = resolve(repoRoot || join(import.meta.dirname, '..'));
  return {
    root,
    canonical: join(root, CANONICAL_RELATIVE_PATH),
    compatibility: join(root, COMPAT_RELATIVE_PATH),
  };
}

function splitCompatibilitySource(source: string): { imports: string[]; structural: string } {
  const lines = source.split(/\r?\n/);
  const imports: string[] = [];
  let index = 0;
  while (index < lines.length && lines[index].trim() === '') index += 1;
  while (index < lines.length && lines[index].trim().startsWith('@import ')) {
    if (!lines[index].includes('design-system/tokens.css')) imports.push(lines[index]);
    index += 1;
  }
  const rest = lines.slice(index).join('\n');
  const structuralMarker = ':where([class^="ui-"], [class*=" ui-"])';
  const markerIndex = rest.indexOf(structuralMarker);
  if (markerIndex === -1) {
    throw new Error(`Compatibility token source is missing structural helper marker: ${structuralMarker}`);
  }
  return {
    imports,
    structural: rest.slice(markerIndex).trim(),
  };
}

export function generateGhostTokenSource(repoRoot?: string): string {
  const paths = sourcePaths(repoRoot);
  const canonical = readFileSync(paths.canonical, 'utf8').trim();
  const compatibility = splitCompatibilitySource(readFileSync(paths.compatibility, 'utf8'));
  return [
    ...compatibility.imports,
    canonical,
    compatibility.structural,
  ].join('\n\n') + '\n';
}

export function readGhostTokenSources(repoRoot?: string): { canonical: string; compatibility: string } {
  const paths = sourcePaths(repoRoot);
  return {
    canonical: readFileSync(paths.canonical, 'utf8'),
    compatibility: readFileSync(paths.compatibility, 'utf8'),
  };
}
