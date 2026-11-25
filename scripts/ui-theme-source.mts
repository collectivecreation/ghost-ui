import fs from 'node:fs';
import path from 'node:path';

const CANONICAL_RELATIVE_PATH = 'design-system/tokens.css';

// Brand + radius override keys ONLY. The preset must never repeat defaults:
// every key here carries an explicit preset value, and cssVars generation
// fails closed if any key stops existing in the canonical source.
const THEME_OVERRIDE_KEYS = Object.freeze([
  '--primary',
  '--accent',
  '--primary-foreground',
  '--radius',
]);

// Optional preset: explicit shadcn roles only. Keep the data in the package
// source so the registry generator and public JS export cannot drift.
const PRESET_RELATIVE_PATH = 'src/components/ui/theme-preset.json';
type ThemeValues = Record<string, string>;
type ThemePreset = { light: ThemeValues; dark: ThemeValues };

function readThemePreset(repoRoot?: string): Readonly<{ light: Readonly<ThemeValues>; dark: Readonly<ThemeValues> }> {
  const root = path.resolve(repoRoot || path.join(import.meta.dirname, '..'));
  const preset: ThemePreset = JSON.parse(fs.readFileSync(path.join(root, PRESET_RELATIVE_PATH), 'utf8'));
  return Object.freeze({ light: Object.freeze({ ...preset.light }), dark: Object.freeze({ ...preset.dark }) });
}

function extractBlock(source: string, startIndex: number): string {
  const open = source.indexOf('{', startIndex);
  if (open === -1) throw new Error('Canonical token source has no declaration block');
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  throw new Error('Canonical token source has an unterminated declaration block');
}

function blockKeys(block: string): Set<string> {
  const keys = new Set<string>();
  for (const match of block.matchAll(/(--[a-z0-9-]+)\s*:/gi)) keys.add(match[1]);
  return keys;
}

// Parse the canonical source into its light (:root) and dark key sets.
// The preset generator validates its override keys against these sets so
// the preset can never silently drift from the canonical contract.
function parseCanonicalScopes(repoRoot?: string): { light: Set<string>; dark: Set<string> } {
  const root = path.resolve(repoRoot || path.join(import.meta.dirname, '..'));
  const source = fs.readFileSync(path.join(root, CANONICAL_RELATIVE_PATH), 'utf8');
  const rootIndex = source.indexOf(':root');
  if (rootIndex === -1) throw new Error('Canonical token source is missing :root');
  const darkIndex = source.indexOf('.dark,');
  if (darkIndex === -1) throw new Error('Canonical token source is missing the dark scope');
  return {
    light: blockKeys(extractBlock(source, rootIndex)),
    dark: blockKeys(extractBlock(source, darkIndex)),
  };
}

// Build the `cssVars` payload for the `ghost-theme` registry item by
// parsing the canonical source. Only the explicit shadcn role/radius preset is
// emitted; every other canonical value stays with `ghost-tokens`.
function generateGhostThemeVars(repoRoot?: string): { light: ThemeValues; dark: ThemeValues } {
  const scopes = parseCanonicalScopes(repoRoot);
  const themePreset = readThemePreset(repoRoot);
  for (const key of THEME_OVERRIDE_KEYS) {
    if (!scopes.light.has(key)) {
      throw new Error(`Theme preset key missing from canonical light scope: ${key}`);
    }
    if (key.startsWith('--color-') && !scopes.dark.has(key)) {
      throw new Error(`Theme preset color key missing from canonical dark scope: ${key}`);
    }
  }
  return {
    light: { ...themePreset.light },
    dark: { ...themePreset.dark },
  };
}

function assertGeneratedThemeFresh(cssVars: unknown, repoRoot?: string, label = 'ghost-theme'): true {
  const expected = generateGhostThemeVars(repoRoot);
  if (JSON.stringify(cssVars) !== JSON.stringify(expected)) {
    throw new Error(
      `Stale generated content for ${label}: theme cssVars do not match ui-theme-source.mts output. Regenerate with ghost:registry before release.`,
    );
  }
  return true;
}

export {
  CANONICAL_RELATIVE_PATH,
  THEME_OVERRIDE_KEYS,
  readThemePreset,
  parseCanonicalScopes,
  generateGhostThemeVars,
  assertGeneratedThemeFresh,
};
