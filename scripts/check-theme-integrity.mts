#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { createRequire } from "node:module";
const root = resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const { generateGhostTokenSource } = require("./ui-token-source.mts") as typeof import("./ui-token-source.mts");
const { assertGeneratedThemeFresh } = require("./ui-theme-source.mts") as typeof import("./ui-theme-source.mts");
const runtimeThemeBridges = ["src/styles.css", "apps/web/src/web.css"];
const readJson = async (file: string) => JSON.parse(await readFile(join(root, file), "utf8"));
const source = await readFile(join(root, "design-system/tokens.css"), "utf8");
const palettes = ["neutral", "stone", "zinc", "mauve", "olive", "mist", "taupe"];
for (const palette of palettes) for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
  if (!source.includes(`--color-${palette}-${step}`)) throw new Error(`Missing ${palette}-${step}`);
}
for (const role of ["background", "foreground", "card", "primary", "secondary", "muted", "accent", "destructive", "border", "input", "ring", "radius"]) {
  if (!source.includes(`--${role}`)) throw new Error(`Missing semantic theme role --${role}`);
}
if (/--(?:ghost|g)-/.test(source)) throw new Error("Legacy theme aliases are not allowed");
for (const file of runtimeThemeBridges) {
  const runtimeSource = await readFile(join(root, file), "utf8");
  const inlineBlocks = [...runtimeSource.matchAll(/@theme\s+inline\s*\{([\s\S]*?)\}/g)].map((match) => match[1]);
  const selfReference = /--([a-z0-9-]+)\s*:\s*var\(\s*--\1\s*\)/g;
  const matches = inlineBlocks.flatMap((block) => [...block.matchAll(selfReference)]);
  if (matches.length) throw new Error(`${file} contains self-referencing inline theme bridges: ${matches.map((match) => `--${match[1]}`).join(", ")}`);
  const referenceBlock = runtimeSource.match(/@theme\s+reference\s*\{([\s\S]*?)\}/)?.[1] ?? "";
  for (const radius of ["sm", "md", "lg", "xl"]) {
    if (!referenceBlock.includes(`--radius-${radius}: var(--radius-${radius})`)) throw new Error(`${file} is missing reference bridge --radius-${radius}`);
  }
  for (const role of ["background", "foreground", "primary", "border", "ring"]) {
    if (!runtimeSource.includes(`--color-${role}: var(--${role})`)) throw new Error(`${file} is missing semantic color bridge --color-${role}`);
  }
  for (const step of ["1", "2", "3", "4", "6", "8"]) {
    if (!runtimeSource.includes(`--spacing-${step}: var(--space-${step})`)) throw new Error(`${file} is missing spacing bridge --spacing-${step}`);
  }
}
const preset = JSON.parse(await readFile(join(root, "src/components/ui/theme-preset.json"), "utf8"));
const themeModule = await readFile(join(root, "packages/ghost-ui/dist/theme.js"), "utf8");
if (!themeModule.includes("GHOST_THEME_PRESET") || !themeModule.includes(preset.light["--primary"])) throw new Error("Package theme export is incomplete");
const packageTokens = await readFile(join(root, "packages/ghost-ui/dist/tokens.css"), "utf8");
if (packageTokens !== generateGhostTokenSource(root)) throw new Error("Package tokens.css drifted from canonical token distribution");
for (const file of ["public/registry.json", "design/ghost-ui/public/r/registry.json"]) {
  const index = await readJson(file);
  const tokens = (index as {items: {name: string; files: {content?: string}[]}[]}).items.filter((item) => item.name === "ghost-tokens");
  const themes = (index as {items: {name: string; cssVars: unknown}[]}).items.filter((item) => item.name === "ghost-theme");
  if (tokens.length !== 1 || themes.length !== 1) throw new Error(`${file} must contain one token item and one theme item`);
  assertGeneratedThemeFresh(themes[0].cssVars, root);
  if (tokens[0].files[0].content && tokens[0].files[0].content !== generateGhostTokenSource(root)) throw new Error(`${file} token payload is stale`);
}
console.log("Theme integrity: PASS");
